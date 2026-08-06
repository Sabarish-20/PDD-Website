export const config = {
    runner: 'local',
    port: 4723,
    path: '/wd/hub',
    specs: [
        './tests/**/*.test.js'
    ],
    exclude: [],
    maxInstances: 1,
    capabilities: [{
        platformName: 'iOS',
        'appium:automationName': 'XCUITest',
        'appium:deviceName': 'iPhone 15 Pro',
        'appium:platformVersion': '17.2',
        'appium:app': '../../ios/build/Build/Products/Debug-iphonesimulator/GriefBridge.app',
        'appium:noReset': true,
        'appium:newCommandTimeout': 240,
        'appium:showXcodeLog': false,
        'appium:wdaLocalPort': 8100,
        'appium:useNewWDA': false
    }],
    logLevel: 'info',
    bail: 0,
    baseUrl: 'http://localhost',
    waitforTimeout: 10000,
    connectionRetryTimeout: 120000,
    connectionRetryCount: 3,
    services: ['appium'],
    framework: 'mocha',
    reporters: ['spec'],
    mochaOpts: {
        ui: 'bdd',
        timeout: 60000
    }
};
