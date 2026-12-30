Pod::Spec.new do |s|
  s.name           = 'VideoExport'
  s.version        = '1.0.0'
  s.summary        = 'Corta, recorta e diminui o vídeo de um post antes de subir.'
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
