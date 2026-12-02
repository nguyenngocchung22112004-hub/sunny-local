param([string]$Workspace=(Join-Path $PSScriptRoot '../../../work'),[string]$Sdk="$env:LOCALAPPDATA/Android/Sdk",[string]$Java='C:/Program Files/Android/Android Studio/jbr/bin',[switch]$AssetsOnly)
$ErrorActionPreference='Stop'
$project=Split-Path $PSScriptRoot -Parent
$stage=Join-Path $Workspace 'apk-local'
$buildTools=Join-Path $Sdk 'build-tools/35.0.0'
function Check-Exit {if($LASTEXITCODE -ne 0){throw "Build tool failed: $LASTEXITCODE"}}
if(-not(Test-Path -LiteralPath (Join-Path $stage 'apktool.yml'))){throw 'Existing decoded Sunny Local Android workspace is required.'}
Copy-Item -LiteralPath (Join-Path $project 'client/Original.js') -Destination (Join-Path $stage 'assets/local/Original.js')
$personalLogin=Join-Path $project 'personal-login.json'
if(Test-Path -LiteralPath $personalLogin){
 $profile=Get-Content -LiteralPath $personalLogin -Raw | ConvertFrom-Json
 if($profile.host -notmatch '^https://[A-Za-z0-9.-]+$' -or $profile.account -notmatch '^[-A-Za-z0-9_]{3,24}$' -or $profile.password.Length -lt 4){throw 'Invalid personal login profile'}
 $clientPath=Join-Path $stage 'assets/local/Original.js'
 $clientSource=[IO.File]::ReadAllText($clientPath)
 $profileJson=$profile | ConvertTo-Json -Compress
 [IO.File]::WriteAllText($clientPath,"var SunnyPersonalLogin=$profileJson;`n"+$clientSource)
}
Copy-Item -LiteralPath (Join-Path $project 'client/main.js') -Destination (Join-Path $stage 'assets/main.js')
$manifest=Join-Path $stage 'AndroidManifest.xml'
$text=[IO.File]::ReadAllText($manifest).Replace('android:versionCode="2"','android:versionCode="3"').Replace('android:versionName="0.2.0"','android:versionName="0.3.0"')
[IO.File]::WriteAllText($manifest,$text)
$yaml=Join-Path $stage 'apktool.yml'
$text=[IO.File]::ReadAllText($yaml).Replace('versionCode: 2','versionCode: 3').Replace('versionName: 0.2.0','versionName: 0.3.0')
[IO.File]::WriteAllText($yaml,$text)
if($AssetsOnly -and (Test-Path -LiteralPath (Join-Path $Workspace 'sunny-original-unsigned.apk'))){
 & (Join-Path $Java 'jar.exe') uf (Join-Path $Workspace 'sunny-original-unsigned.apk') -C $stage 'assets/local/Original.js' -C $stage 'assets/main.js'; Check-Exit
}else{& (Join-Path $Java 'java.exe') -jar (Join-Path $Workspace 'apktool.jar') b $stage -o (Join-Path $Workspace 'sunny-original-unsigned.apk'); Check-Exit}
& (Join-Path $buildTools 'zipalign.exe') -f -p 4 (Join-Path $Workspace 'sunny-original-unsigned.apk') (Join-Path $Workspace 'sunny-original-aligned.apk'); Check-Exit
& (Join-Path $Java 'java.exe') -jar (Join-Path $buildTools 'lib/apksigner.jar') sign --ks (Join-Path $project '../SunnyLocal/android/local-dev.p12') --ks-pass pass:sunny-local-dev --out (Join-Path $project 'Sunny-Rebirth-Local.apk') (Join-Path $Workspace 'sunny-original-aligned.apk'); Check-Exit
& (Join-Path $Java 'java.exe') -jar (Join-Path $buildTools 'lib/apksigner.jar') verify --verbose (Join-Path $project 'Sunny-Rebirth-Local.apk'); Check-Exit
