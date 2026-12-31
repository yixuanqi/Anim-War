"""Local regression tests. No access to the project's real Git index."""
import json
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch
import zipfile

sys.path.insert(0,str(Path(__file__).resolve().parent))
import git_delivery as delivery
import git_cache as cache

class DeliveryTest(unittest.TestCase):
    def setUp(self):
        tmp=tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root=Path(tmp.name)
        self.base=self.root/delivery.BASE
        self.base.mkdir(parents=True)
        self.names=['Quality/evidence/test/input.jpg','GameChecker/v21/results/samples.json']
        self.data=b'original'
        self.h=delivery.sha(self.data)
        self.z=self.base/'samples-01.zip'
        with zipfile.ZipFile(self.z,'x') as z:z.writestr(self.h,self.data)
        self.catalog()

    def catalog(self,**extra):
        entry={'file':self.z.name,'entries':dict.fromkeys(self.names,self.h),
               'sha256':delivery.sha(self.z.read_bytes()),**extra}
        (self.base/'catalog.json').write_text(json.dumps({'format':1,'archives':[entry]}),'utf8')

    def test_hydrate_is_idempotent_and_check_is_read_only(self):
        with self.assertRaises(ValueError):delivery.hydrate(self.root,True)
        self.assertFalse((self.root/self.names[0]).exists())
        self.assertEqual(delivery.hydrate(self.root),2)
        self.assertEqual(delivery.hydrate(self.root,True),2)
        self.assertEqual(delivery.hydrate(self.root),2)
        for n in self.names:self.assertEqual((self.root/n).read_bytes(),self.data)

    def test_conflict_aborts_before_any_write(self):
        p=self.root/self.names[1]
        p.parent.mkdir(parents=True)
        p.write_bytes(b'other')
        with self.assertRaises(ValueError):delivery.hydrate(self.root)
        self.assertEqual(p.read_bytes(),b'other')
        self.assertFalse((self.root/self.names[0]).exists())

    def test_bad_archives_and_paths(self):
        for name in ('Quality/evidence/../source','Quality/evidence//a','GameChecker/v2/../a',
                     'Quality/evidence/.git/config','M8/a','C:/dst','/tmp/out','D24R7/make.py'):
            self.catalog(entries={name:self.h})
            with self.assertRaises(ValueError):delivery.catalog(self.root)
        self.catalog(entries={self.names[0]:self.h,self.names[0].replace('input','INPUT'):self.h})
        with self.assertRaises(ValueError):delivery.catalog(self.root)
        self.catalog()
        with self.z.open('ab') as f:f.write(b'tamper')
        with self.assertRaises(ValueError):delivery.hydrate(self.root)

    def test_unknown_ignored_output_blocks_audit(self):
        with patch.object(delivery,'ROOT',self.root),patch.object(delivery,'gitset',return_value=(set(),set())),\
             patch.object(delivery,'intended',return_value=set()),patch.object(delivery,'paths',return_value={'Quality/evidence/run/new.cjs'}):
            with self.assertRaisesRegex(ValueError,'inspect outputs'):delivery.audit()

    def test_recover_exact_prefix_and_no_overwrite(self):
        store=self.root/'backup'
        store.mkdir()
        (store/'store.zip').write_bytes(self.z.read_bytes())
        index={'draft/a.js':[self.h,len(self.data)],'draft2/b.js':[self.h,len(self.data)]}
        dst=self.root/'restore'
        cache.restore(store,index,'draft',dst)
        self.assertTrue((dst/'draft/a.js').is_file())
        self.assertFalse((dst/'draft2').exists())
        with self.assertRaises(RuntimeError):cache.restore(store,index,'draft',dst)
        with self.assertRaises(RuntimeError):cache.restore(store,index,'..',self.root/'other')

if __name__=='__main__':unittest.main()
