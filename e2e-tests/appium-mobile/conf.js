export const capabilities = {
  platformName: 'iOS',
  'appium:automationName': 'XCUITest',
  'appium:deviceName': 'iPhone 15 Pro',
  'appium:platformVersion': '17.2',
  'appium:app': 'build/Build/Products/Debug-iphonesimulator/PDD.app',
  'appium:noReset': true,
  'appium:newCommandTimeout': 240,
  'appium:showXcodeLog': false,
  'appium:wdaLocalPort': 8100,
  'appium:useNewWDA': false
};

export const connectionOptions = {
  path: '/wd/hub',
  port: 4723,
  capabilities: capabilities
};
