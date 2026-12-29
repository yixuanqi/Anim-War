# The replay starts only after every original decision has been sealed.
param([ValidateSet('replay','phase','score')] [string]$Job)
$ErrorActionPreference='Stop'
$needs=@{
 phase=@('GameChecker/reports/Q5-blind/B/result.json')
 replay=@('GameChecker/reports/Q5-blind/A/result.json','GameChecker/reports/Q5-blind/B/result.json','GameChecker/reports/Q5-blind/C/result.json')
 score=@('GameChecker/reports/Q5-cards-A/after.json','GameChecker/reports/Q5-cards-B/after.json','GameChecker/reports/Q5-cards-C/after.json','Quality/logs/Q5-replay.done','Quality/logs/Q5-phase.done','Quality/evidence/Q5-boxaligned/box.json')
}
$tag="Q5-$Job"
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
