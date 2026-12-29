param([ValidateSet('view','world','motion','study','extra')] [string]$Group)
[Console]::OutputEncoding=[System.Text.Encoding]::UTF8; $ErrorActionPreference='Stop'
$dispatch=@{
 view=@('view m5','quiet quiet')
 world=@('m4-restore m4-restore','m4 m4','m3-w m3-w','m6 m6','sweep sweep')
 motion=@('W-motion m2','W-m1 m1','W-m8 m8','wolf wolf')
 study=@('meter study meter','proof study proof')
 extra=@('paired paired','camera camera-probe','sight sight-probe','boxaligned box-plus')
}
foreach($item in $dispatch[$Group]){
 $id,$job,$arg=$item.Split(' ')
 $tag='QZ-'+$id
 $log="Quality/logs/$tag.log"
 if(Test-Path -LiteralPath $log){throw "duplicate $tag"}
 $start=Get-Date
 if ($Group -eq 'extra'){
  node "Quality/qa/$job.cjs" $tag D24R/dist/river.html *> $log
 } elseif ($arg) {
  node Quality/qa/run.cjs R $tag $job $arg *> $log
 } else {
  node Quality/qa/run.cjs R $tag $job *> $log
 }
 $ret=$LASTEXITCODE
 "$tag $ret $($start.ToString('s')) $((Get-Date).ToString('s'))" | Tee-Object -FilePath "Quality/logs/QZ-$Group-runs.txt" -Append
 if ($ret -eq 3){exit 3}
}




