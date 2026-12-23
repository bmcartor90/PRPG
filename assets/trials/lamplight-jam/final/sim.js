// Node: loads the whole simulation into globalThis.G. A file that does not exist yet is skipped.
const fs=require('fs'); for(const f of ['core','toys','foes','level']) if(fs.existsSync(__dirname+'/'+f+'.js')) require('./'+f+'.js');
module.exports=globalThis.G;
