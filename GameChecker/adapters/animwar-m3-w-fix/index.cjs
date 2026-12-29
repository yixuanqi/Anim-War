'use strict';
const plugin=require('../animwar-m3/index.cjs').adapter(true,true);
module.exports={...plugin,drivers:[...plugin.drivers,require.resolve('../animwar-m3/index.cjs')]};
