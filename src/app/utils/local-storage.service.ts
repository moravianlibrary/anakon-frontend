export class LocalStorage {

  constructor() {
  }

  static getStringProperty(property: string, defaultValue: string = ''): string {
    const value = localStorage.getItem(property);
    if (value == "") {
      return "";
    }
    return localStorage.getItem(property) || defaultValue;
  }

  static setStringProperty(property: string, value: string) {
    return localStorage.setItem(property, value);
  }
  static getBoolProperty(property: string, defaultValue: boolean = false) {
    const prop = LocalStorage.getStringProperty(property);
    if (prop) {
      return prop === '1';
    } else {
      return defaultValue;
    }
  }

  static setBoolProperty(property: string, value: boolean) {
    LocalStorage.setStringProperty(property, value ? '1' : '0');
  }

}
