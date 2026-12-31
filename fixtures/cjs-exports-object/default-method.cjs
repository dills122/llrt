class Settings {
  port = 8080;
  Object = "object"; // Hides the global in the generated module

  default() {
    return 80;
  }
}

module.exports = new Settings();
