//=======[ Settings, Imports & Data ]==========================================

var PORT = 3000;

var express = require('express');
var app = express();
var connection = require('./mysql-connector');

// to parse application/json
app.use(express.json());
// to serve static files
app.use(express.static('/home/node/app/static/'));

//=======[ Main module code ]==================================================

app.get('/devices', function (req, res, next) {
    connection.query("SELECT * FROM Devices", function (error, respuesta, campos) {
        if (error != null) {
            res.status(500).send({ mensaje: "No funciono la consulta" })
        } else {
            res.status(200).send(respuesta);
        }
    });
});

app.get('/devices/:id', function (req, res, next) {
    connection.query("SELECT * FROM Devices where id= " + req.params.id, function (error, respuesta, campos) {
        if (error != null) {
            res.status(500).send({ mensaje: "No funciono la consulta " + error })
        } else {
            res.status(200).send(respuesta);
        }

    });
});

app.post('/cambiarEstado', (req, res, next) => {
    if (req.body.id != undefined) {
        console.log(req.body.id);
        console.log(req.body.state);
        res.send({ mensaje: 'salio todo bien' });
    } else {
        res.status(409).send({ mensaje: 'No estaba el id' })
    }
})

app.listen(PORT, function (req, res) {
    console.log("NodeJS API running correctly");
});

//=======[ End of file ]=======================================================
