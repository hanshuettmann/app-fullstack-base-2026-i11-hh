//=======[ Settings, Imports & Data ]==========================================

var mysql = require('mysql');

var pool = mysql.createPool({
    host     : 'mysql-server',
    port     : '3306',
    user     : 'root',
    password : 'userpass',
    database : 'smart_home'
});

module.exports = pool;

//=======[ End of file ]=======================================================
