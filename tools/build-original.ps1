param([switch]$AssetsOnly,[string]$ProfilePath,[string]$OutputPath)
$ErrorActionPreference='Stop'
$project=Split-Path $PSScriptRoot -Parent
$workspace=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../../../work/upgrade-2023/android'))
$stage=Join-Path $workspace 'apk-local'
$java='C:/Program Files/Android/Android Studio/jbr/bin'
$buildTools=Join-Path $env:LOCALAPPDATA 'Android/Sdk/build-tools/35.0.0'
function Check-Exit {if($LASTEXITCODE -ne 0){throw 'Build tool failed'}}
& node (Join-Path $PSScriptRoot 'verify-2023-assets.cjs'); Check-Exit
& node --check (Join-Path $project 'client/WhoWho.js'); Check-Exit
& node --check (Join-Path $project 'client/Original.js'); Check-Exit
& node (Join-Path $PSScriptRoot 'prepare-whoswho.cjs'); Check-Exit
& node (Join-Path $PSScriptRoot 'package-whoswho.cjs') $stage; Check-Exit
$profileFile=if($ProfilePath){$ProfilePath}else{Join-Path $project 'personal-login.json'}
$outputFile=if($OutputPath){$OutputPath}else{Join-Path $project 'Sunny-Rebirth-Local.apk'}
$profile=Get-Content -LiteralPath $profileFile -Raw | ConvertFrom-Json
if($profile.host -notmatch '^https?://[A-Za-z0-9.-]+(?::[0-9]+)?(?:/2023)?$' -or $profile.account -notmatch '^[-A-Za-z0-9_]{3,24}$' -or $profile.password.Length -lt 4){throw 'Invalid personal login profile'}
$profileJson=$profile | ConvertTo-Json -Compress
$source='var SunnyVietContent='+[IO.File]::ReadAllText((Join-Path $project 'client/Vietnamese-content.json'))+';'+[Environment]::NewLine+[IO.File]::ReadAllText((Join-Path $project 'client/Vietnamese.js'))+[Environment]::NewLine+[IO.File]::ReadAllText((Join-Path $project 'client/WhoWho.js'))+[Environment]::NewLine+[IO.File]::ReadAllText((Join-Path $project 'client/Original.js'))
[IO.File]::WriteAllText((Join-Path $stage 'assets/local/Original.js'),"var SunnyPersonalLogin=$profileJson;`n"+$source)
Copy-Item -LiteralPath (Join-Path $project 'client/main.js') -Destination (Join-Path $stage 'assets/main.js')
$manifest=Join-Path $stage 'AndroidManifest.xml'
$text=[IO.File]::ReadAllText($manifest) -replace 'android:versionCode="[0-9]+"','android:versionCode="7"' -replace 'android:versionName="[^"]+"','android:versionName="0.5.0"'
[IO.File]::WriteAllText($manifest,$text)
$yaml=Join-Path $stage 'apktool.yml'
$text=[IO.File]::ReadAllText($yaml) -replace 'versionCode: [0-9]+','versionCode: 7' -replace 'versionName: [0-9.]+','versionName: 0.5.0'
[IO.File]::WriteAllText($yaml,$text)
$unsigned=Join-Path $workspace 'sunny-original-unsigned.apk'
$aligned=Join-Path $workspace 'sunny-original-aligned.apk'
if($AssetsOnly -and (Test-Path -LiteralPath $unsigned)){
 & (Join-Path $java 'jar.exe') uf $unsigned -C $stage 'assets/local/Original.js' -C $stage 'assets/main.js' -C $stage 'assets/res'; Check-Exit
}else{
 & (Join-Path $java 'java.exe') -jar (Join-Path $PSScriptRoot '../../../work/apktool.jar') b $stage -o $unsigned; Check-Exit
}
& (Join-Path $buildTools 'zipalign.exe') -f -p 4 $unsigned $aligned; Check-Exit
& (Join-Path $java 'java.exe') -jar (Join-Path $buildTools 'lib/apksigner.jar') sign --ks (Join-Path $project '../SunnyLocal/android/local-dev.p12') --ks-pass pass:sunny-local-dev --out $outputFile $aligned; Check-Exit
& (Join-Path $java 'java.exe') -jar (Join-Path $buildTools 'lib/apksigner.jar') verify --verbose $outputFile; Check-Exit
