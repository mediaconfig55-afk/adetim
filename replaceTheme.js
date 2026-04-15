const fs = require('fs');
const path = require('path');

const files = [
  'app/(tabs)/_layout.tsx',
  'app/(tabs)/stats.tsx',
  'app/(tabs)/settings.tsx',
  'app/(tabs)/log.tsx',
  'app/(tabs)/index.tsx',
  'app/(tabs)/calendar.tsx',
  'src/components/LockScreen.tsx',
  'app/setup.tsx',
  'app/onboarding.tsx'
];

for (const f of files) {
  const p = path.join(__dirname, f);
  if (!fs.existsSync(p)) continue;

  let content = fs.readFileSync(p, 'utf8');

  // Add getActiveTheme to import
  content = content.replace(/import \{.*?LightTheme.*?(?:,\s*DarkTheme.*?|.*?DarkTheme.*?)*\}.*?from '..\/..\/src\/themes';/g, "import { getActiveTheme, LightTheme, DarkTheme, VIPColors, CyclePhaseColors } from '../../src/themes';");
  content = content.replace(/import \{.*?LightTheme.*?(?:,\s*DarkTheme.*?|.*?DarkTheme.*?)*\}.*?from '..\/src\/themes';/g, "import { getActiveTheme, LightTheme, DarkTheme, VIPColors, CyclePhaseColors } from '../src/themes';");

  // Fix if duplicate imports exist (clean up later) or just let it be. Actually, maybe just replacing LightTheme, DarkTheme is safer.
  // Better yet, regex for const theme = isDarkMode ? DarkTheme : LightTheme;
  const target = "const theme = isDarkMode ? DarkTheme : LightTheme;";
  const replacement = "const settings = useAppStore((s) => s.settings);\n  const theme = getActiveTheme(isDarkMode, settings?.theme || 'default');";

  if (content.includes(target)) {
    content = content.replace(target, replacement);
    // ensure useAppStore and getActiveTheme are imported if we added them
    fs.writeFileSync(p, content, 'utf8');
    console.log('Updated ' + f);
  }
}
