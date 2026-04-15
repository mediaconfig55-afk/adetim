const { withMainActivity, withMainApplication } = require('@expo/config-plugins');

module.exports = function withAndroidPackageFix(config) {
  const replacePackage = (content) => {
    return content.replace(/^package\s+com\.adetim/m, 'package com.adetakvim.app\n\nimport com.adetakvim.app.BuildConfig');
  };

  config = withMainActivity(config, (config) => {
    if (config.modResults.contents.includes('package com.adetim')) {
        config.modResults.contents = replacePackage(config.modResults.contents);
    }
    return config;
  });

  config = withMainApplication(config, (config) => {
    if (config.modResults.contents.includes('package com.adetim')) {
        config.modResults.contents = replacePackage(config.modResults.contents);
    }
    return config;
  });

  return config;
};
