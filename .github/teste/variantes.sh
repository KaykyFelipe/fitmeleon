ajuste() { xcrun simctl spawn booted defaults write com.apple.Accessibility "$1" -bool "$2"; }
xcrun simctl ui booted appearance light
if [ -d /Applications/Xcode_26.6.app ]; then variante A-claro "gestos janelas"; else variante A-claro gestos; fi
variante B-antes gestos -semModulo 1 -semPulso 1
xcrun simctl ui booted increase_contrast enabled
variante C-contraste-antes gestos -semModulo 1 -semPulso 1
variante D-contraste-agora gestos
xcrun simctl ui booted increase_contrast disabled
ajuste EnhancedBackgroundContrastEnabled YES
xcrun simctl spawn booted notifyutil -p com.apple.accessibility.cache.enhance.background.contrast
variante E-opaco-antes gestos -semModulo 1 -semPulso 1
variante F-opaco-agora gestos
