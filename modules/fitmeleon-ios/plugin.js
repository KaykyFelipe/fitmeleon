// Põe no projeto do iPhone a extensão que desenha a Ilha Dinâmica. Ela é um programa à parte, dentro do app, só com código da Apple:
// sem bibliotecas e sem grupo de dados, para funcionar também no .ipa assinado com Apple ID grátis.
/* global __dirname */
const { IOSConfig, withDangerousMod, withInfoPlist, withXcodeProject } = require('expo/config-plugins');
const { cpSync, mkdirSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');

const NAME = 'FitmeleonIlha';
/** O que a extensão divide com o app, da pasta ios, e o que é só dela, da pasta ios/ilha. */
const SHARED = ['LembreteAttributes.swift', 'TreinoAttributes.swift'];
/** Os botões da ilha. Entra também no alvo do app, que é quem o sistema acorda quando alguém toca: em uma biblioteca, ele poderia não achar. */
const TAP = 'ToqueDaIlha.swift';
const OWN = [TAP, 'TreinoIlha.swift', `${NAME}.swift`];
const SOURCES = [...SHARED, ...OWN];
/** Os botões e os lembretes com hora marcada são do iOS 26. */
const IOS = '26.0';

const plist = (version) => `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleDevelopmentRegion</key>
  <string>pt-BR</string>
  <key>CFBundleDisplayName</key>
  <string>Fitmeleon</string>
  <key>CFBundleExecutable</key>
  <string>$(EXECUTABLE_NAME)</string>
  <key>CFBundleIdentifier</key>
  <string>$(PRODUCT_BUNDLE_IDENTIFIER)</string>
  <key>CFBundleInfoDictionaryVersion</key>
  <string>6.0</string>
  <key>CFBundleName</key>
  <string>$(PRODUCT_NAME)</string>
  <key>CFBundlePackageType</key>
  <string>XPC!</string>
  <key>CFBundleShortVersionString</key>
  <string>${version}</string>
  <key>CFBundleVersion</key>
  <string>$(CURRENT_PROJECT_VERSION)</string>
  <key>NSExtension</key>
  <dict>
    <key>NSExtensionPointIdentifier</key>
    <string>com.apple.widgetkit-extension</string>
  </dict>
</dict>
</plist>
`;

const withFiles = (config) =>
  withDangerousMod(config, [
    'ios',
    (mod) => {
      const from = join(__dirname, 'ios');
      const to = join(mod.modRequest.platformProjectRoot, NAME);
      mkdirSync(to, { recursive: true });
      for (const file of SHARED) cpSync(join(from, file), join(to, file));
      for (const file of OWN) cpSync(join(from, 'ilha', file), join(to, file));
      cpSync(join(from, 'ilha', TAP), join(mod.modRequest.platformProjectRoot, mod.modRequest.projectName, TAP));
      writeFileSync(join(to, 'Info.plist'), plist(mod.version ?? '1.0.0'));
      return mod;
    },
  ]);

const withTarget = (config) =>
  withXcodeProject(config, (mod) => {
    const project = mod.modResults;
    if (project.pbxTargetByName(NAME)) return mod;
    const settings = project.pbxXCBuildConfigurationSection();
    const mine = (key) => Object.values(settings).find((c) => c.buildSettings?.[key] !== undefined)?.buildSettings[key];
    // O pacote xcode só liga um alvo ao outro se estas duas listas já existirem.
    const { objects } = project.hash.project;
    objects.PBXTargetDependency ??= {};
    objects.PBXContainerItemProxy ??= {};

    const app = mod.modRequest.projectName;
    IOSConfig.XcodeUtils.addBuildSourceFileToGroup({ filepath: join(app, TAP), groupName: app, project });

    const group = project.addPbxGroup([...SOURCES, 'Info.plist'], NAME, NAME);
    const root = project.getFirstProject().firstProject.mainGroup;
    project.addToPbxGroup(group.uuid, root);

    const target = project.addTarget(NAME, 'app_extension', NAME, `${mod.ios.bundleIdentifier}.ilha`);
    project.addBuildPhase(SOURCES, 'PBXSourcesBuildPhase', 'Sources', target.uuid);
    project.addBuildPhase([], 'PBXFrameworksBuildPhase', 'Frameworks', target.uuid);
    project.addBuildPhase([], 'PBXResourcesBuildPhase', 'Resources', target.uuid);

    const list = project.pbxXCConfigurationList()[target.pbxNativeTarget.buildConfigurationList];
    for (const { value } of list.buildConfigurations) {
      Object.assign(settings[value].buildSettings, {
        APPLICATION_EXTENSION_API_ONLY: 'YES',
        CURRENT_PROJECT_VERSION: mine('CURRENT_PROJECT_VERSION') ?? 1,
        GENERATE_INFOPLIST_FILE: 'NO',
        INFOPLIST_FILE: `${NAME}/Info.plist`,
        IPHONEOS_DEPLOYMENT_TARGET: IOS,
        SWIFT_ACTIVE_COMPILATION_CONDITIONS: '"$(inherited) ILHA"',
        SWIFT_VERSION: '5.0',
        TARGETED_DEVICE_FAMILY: '"1"',
      });
    }
    return mod;
  });

module.exports = (config) =>
  withTarget(
    withFiles(
      withInfoPlist(config, (mod) => {
        mod.modResults.NSSupportsLiveActivities = true;
        return mod;
      }),
    ),
  );
