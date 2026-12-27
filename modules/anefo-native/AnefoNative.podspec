require 'json'

package = JSON.parse(File.read(File.join(__dir__, 'package.json')))

Pod::Spec.new do |s|
  s.name = 'AnefoNative'
  s.version = package['version']
  s.summary = package['description']
  s.homepage = 'https://github.com/Anefo/anefo'
  s.license = 'MIT'
  s.author = 'Anefo'
  s.platforms = { :ios => min_ios_version_supported }
  s.source = { :path => '.' }
  s.source_files = 'ios/**/*.{h,mm}'
  install_modules_dependencies(s)
end
