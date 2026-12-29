'use strict';
const plugin=require('../animwar-m3/index.cjs').adapter(false,true);
module.exports={...plugin,drivers:[...plugin.drivers,require.resolve('../animwar-m3/index.cjs')]};
