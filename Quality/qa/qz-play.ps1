# The replay starts only after every original decision has been sealed.
param([ValidateSet('replay','phase','score')] [string]$Job)
$ErrorActionPreference='Stop'
$needs=@{
 phase=@('GameChecker/reports/QZ-blind/B/result.json')
 replay=@('GameChecker/reports/QZ-blind/A/result.json','GameChecker/reports/QZ-blind/B/result.json','GameChecker/reports/QZ-blind/C/result.json')
 score=@('GameChecker/reports/QZ-cards-A/after.json','GameChecker/reports/QZ-cards-B/after.json','GameChecker/reports/QZ-cards-C/after.json','Quality/logs/QZ-replay.done','Quality/logs/QZ-phase.done','Quality/evidence/QZ-boxaligned/box.json')
}
$tag="QZ-$Job"
$log="Quality/logs/$tag.log"
if(Test-Path -LiteralPath $log){throw "duplicate $tag"}
$limit=(Get-Date).AddMinutes(28)
foreach($file in $needs[$Job]) {
 while(!(Test-Path -LiteralPath $file)){
  if((Get-Date) -gt $limit){ throw "Missing $file" }
  Start-Sleep -Seconds 6
 }
}
Start-Sleep -Seconds 2
if($Job -eq 'replay'){
 node Quality/qa/run.cjs R $tag study replay *> $log
}else{
 node Quality/qa/run.cjs R $tag $Job *> $log
}
$ret=$LASTEXITCODE
if($ret -eq 0){(Get-Date).ToString('s') | Set-Content -LiteralPath "Quality/logs/$tag.done"}
Get-Content $log -Tail 6
exit $ret




