param([string]$Prefix, [string[]]$Jobs, [string]$HomeDir='GameChecker')
$ErrorActionPreference='Stop'
foreach ($job in $Jobs) {
  $tag="$Prefix-$job"
  $adapter=if($job -eq 'm1'){'animwar'}else{"animwar-$job"}
  $log="Quality/logs/$tag.log"
  if(Test-Path -LiteralPath $log){throw "duplicate $tag"}
  $start=Get-Date
  node "$HomeDir/cli.cjs" run $adapter --label $tag *> $log
  $ret=$LASTEXITCODE
  $end=Get-Date
  "$tag $ret $($start.ToString('s')) $($end.ToString('s'))" | Tee-Object -FilePath "Quality/logs/$Prefix-runs.txt" -Append
  Get-Content -Encoding utf8 $log -Tail 3
  if ($ret -eq 3){exit 3}
}
