Pod::Spec.new do |s|
  s.name           = 'FitmeleonIos'
  s.version        = '1.0.0'
  s.summary        = 'O que a barra de abas do iPhone precisa e o React Native não oferece.'
  s.description    = s.summary
  s.license        = 'UNLICENSED'
  s.author         = 'Fitmeleon'
  s.homepage       = 'https://github.com/KaykyFelipe/fitmeleon'
  s.platforms      = { :ios => '16.4' }
  s.source         = { git: 'https://github.com/KaykyFelipe/fitmeleon.git' }

  s.dependency 'ExpoModulesCore'

  s.static_framework = true
  s.source_files = '**/*.{h,m,swift}'
end
