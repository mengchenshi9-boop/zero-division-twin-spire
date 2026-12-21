'use strict';
const {production}=require('../server/db.cjs');
const {handler}=require('../server/http.cjs');
module.exports=handler(production());
