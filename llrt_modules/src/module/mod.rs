// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
use std::{
    cell::RefCell,
    collections::{HashMap, HashSet},
    marker::PhantomData,
    rc::Rc,
};

use llrt_utils::{
    ctx::CtxExt,
    module::{export_default, ModuleInfo},
    result::ResultExt,
};
use rquickjs::{
    atom::PredefinedAtom,
    function::Constructor,
    module::{Declarations, Exports, ModuleDef},
    object::Accessor,
    prelude::{Func, This},
    Ctx, Error, Exception, Function, JsLifetime, Module, Object, Result, Value,
};

pub mod loader;
mod require;
pub mod resolver;

use crate::CJS_IMPORT_PREFIX;

#[derive(JsLifetime)]
pub struct ModuleNames<'js> {
    list: HashSet<String>,
    _marker: PhantomData<&'js ()>,
}

impl ModuleNames<'_> {
    pub fn new(names: HashSet<String>) -> Self {
        Self {
            list: names,
            _marker: PhantomData,
        }
    }

    pub fn get_list(&self) -> HashSet<String> {
        self.list.clone()
    }
}

#[derive(Default)]
pub struct RequireState<'js> {
    pub cache: HashMap<Rc<str>, Value<'js>>,
    pub exports: HashMap<Rc<str>, Value<'js>>,
    pub progress: HashMap<Rc<str>, Object<'js>>,
}

unsafe impl<'js> JsLifetime<'js> for RequireState<'js> {
    type Changed<'to> = RequireState<'to>;
}

#[derive(Clone, JsLifetime)]
struct Hook<'js> {
    resolve: Option<Function<'js>>,
    load: Option<Function<'js>>,
}

#[derive(JsLifetime)]
pub struct ModuleHookState<'js> {
    hooks: Vec<Hook<'js>>,
}

impl Default for ModuleHookState<'_> {
    fn default() -> Self {
        Self::new()
    }
}

impl ModuleHookState<'_> {
    fn new() -> Self {
        Self { hooks: Vec::new() }
    }
}

/// The ES modules the package loader has declared, by resolved path
pub(crate) struct ModuleCache<'js> {
    esm: HashMap<Rc<str>, CachedModule<'js>>,
    weak_ref: Option<Constructor<'js>>,
    deref: Option<Function<'js>>,
}

struct CachedModule<'js> {
    module: Module<'js>,
    /// A `WeakRef` to `import.meta`, which QuickJS releases with the module
    meta: Option<Object<'js>>,
}

unsafe impl<'js> JsLifetime<'js> for ModuleCache<'js> {
    type Changed<'to> = ModuleCache<'to>;
}

impl<'js> ModuleCache<'js> {
    fn new(ctx: &Ctx<'js>) -> Result<Self> {
        let weak_ref: Option<Constructor> = ctx.globals().get("WeakRef")?;
        let deref = match &weak_ref {
            Some(weak_ref) => {
                let prototype: Object = weak_ref.get(PredefinedAtom::Prototype)?;
                Some(prototype.get("deref")?)
            },
            None => None,
        };

        Ok(Self {
            esm: HashMap::new(),
            weak_ref,
            deref,
        })
    }

    /// QuickJS frees modules when loading fails, so a cached one may be gone
    pub(crate) fn get(&self, path: &str) -> Result<Option<Module<'js>>> {
        let Some(cached) = self.esm.get(path) else {
            return Ok(None);
        };
        if let (Some(meta), Some(deref)) = (&cached.meta, &self.deref) {
            let meta: Value = deref.call((This(meta.clone()),))?;
            if meta.is_undefined() {
                return Ok(None);
            }
        }
        Ok(Some(cached.module.clone()))
    }

    pub(crate) fn insert(&mut self, path: &str, module: Module<'js>) -> Result<()> {
        let meta = match &self.weak_ref {
            Some(weak_ref) => Some(weak_ref.construct((module.meta()?,))?),
            None => None,
        };
        self.esm.insert(path.into(), CachedModule { module, meta });
        Ok(())
    }
}

pub struct ModuleModule;

fn create_require(ctx: Ctx<'_>) -> Result<Value<'_>> {
    ctx.globals()
        .get::<_, Function>("require")
        .map(|f| f.into())
        .map_err(|_| Exception::throw_reference(&ctx, "create_require is not supported"))
}

fn is_builtin(ctx: Ctx<'_>, name: String) -> Result<bool> {
    let module_list = ctx
        .userdata::<ModuleNames>()
        .ok_or_else(|| Exception::throw_reference(&ctx, "is_builtin is not supported"))?
        .get_list();

    Ok(module_list.contains(&name))
}

pub fn register_hooks<'js>(ctx: Ctx<'js>, hooks_obj: Object<'js>) -> Result<()> {
    let resolve = hooks_obj.get::<_, Function>("resolve").ok();
    let load = hooks_obj.get::<_, Function>("load").ok();

    let hook = Hook { resolve, load };

    let binding = ctx.userdata::<RefCell<ModuleHookState>>().or_throw(&ctx)?;
    let mut state = binding.borrow_mut();
    state.hooks.push(hook);

    Ok(())
}

impl ModuleDef for ModuleModule {
    fn declare(declare: &Declarations) -> Result<()> {
        declare.declare("builtinModules")?;
        declare.declare("createRequire")?;
        declare.declare("isBuiltin")?;
        declare.declare("registerHooks")?;
        declare.declare("default")?;

        Ok(())
    }

    fn evaluate<'js>(ctx: &Ctx<'js>, exports: &Exports<'js>) -> Result<()> {
        export_default(ctx, exports, |default| {
            let module_list = ctx
                .userdata::<ModuleNames>()
                .map_or_else(HashSet::new, |v| v.get_list());

            default.set("builtinModules", module_list)?;
            default.set("createRequire", Func::from(create_require))?;
            default.set("isBuiltin", Func::from(is_builtin))?;
            default.set("registerHooks", Func::from(register_hooks))?;

            Ok(())
        })?;

        Ok(())
    }
}

impl From<ModuleModule> for ModuleInfo<ModuleModule> {
    fn from(val: ModuleModule) -> Self {
        ModuleInfo {
            name: "module",
            module: val,
        }
    }
}

pub fn init(ctx: &Ctx) -> Result<()> {
    let globals = ctx.globals();

    ctx.store_userdata(RefCell::new(RequireState::default()))?;
    ctx.store_userdata(RefCell::new(ModuleHookState::default()))?;
    ctx.store_userdata(RefCell::new(ModuleCache::new(ctx)?))?;

    let exports_accessor = Accessor::new(
        |ctx| {
            struct Args<'js>(Ctx<'js>);
            let Args(ctx) = Args(ctx);
            let name = ctx.get_script_or_module_name()?;
            let name = name.trim_start_matches(CJS_IMPORT_PREFIX);

            let binding = ctx.userdata::<RefCell<RequireState>>().unwrap();
            let mut state = binding.borrow_mut();

            if let Some(value) = state.exports.get(name) {
                Ok::<_, Error>(value.clone())
            } else {
                let obj = Object::new(ctx.clone())?.into_value();
                state.exports.insert(name.into(), obj.clone());
                Ok::<_, Error>(obj)
            }
        },
        |ctx, exports| {
            struct Args<'js>(Ctx<'js>, Value<'js>);
            let Args(ctx, exports) = Args(ctx, exports);
            let name = ctx.get_script_or_module_name()?;
            let name = name.trim_start_matches(CJS_IMPORT_PREFIX);
            let binding = ctx.userdata::<RefCell<RequireState>>().unwrap();
            let mut state = binding.borrow_mut();
            state.exports.insert(name.into(), exports);
            Ok::<_, Error>(())
        },
    )
    .configurable()
    .enumerable();

    globals.prop("exports", exports_accessor)?;
    globals.set("require", Func::from(require::require))?;

    let module = Object::new(ctx.clone())?;
    module.prop("exports", exports_accessor)?;
    globals.prop("module", module)?;

    Ok(())
}
