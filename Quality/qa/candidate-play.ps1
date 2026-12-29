# The replay starts only after every original decision has been sealed.
param([ValidateSet('replay','phase','score')] [string]$Job)
$ErrorActionPreference='Stop'
$needs=@{
 phase=@('GameChecker/reports/QY-blind/B/result.json')
 replay=@('GameChecker/reports/QY-blind/A/result.json','GameChecker/reports/QY-blind/B/result.json','GameChecker/reports/QY-blind/C/result.json')
 score=@('GameChecker/reports/QY-cards-A/after.json','GameChecker/reports/QY-cards-B/after.json','GameChecker/reports/QY-cards-C/after.json','Quality/logs/QY-replay.done','Quality/logs/QY-phase.done','Quality/evidence/QY-boxaligned/box.json')
}
$tag="QY-$Job"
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



