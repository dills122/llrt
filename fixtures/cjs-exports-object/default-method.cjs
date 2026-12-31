class Settings {
  port = 8080;

  default() {
    return 80;
  }
}

module.exports = new Settings();
