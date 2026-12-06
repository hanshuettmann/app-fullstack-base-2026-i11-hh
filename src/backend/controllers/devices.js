const connection = require('../mysql-connector');

function getDevices(req, res) {
    connection.query('SELECT * FROM Devices', function (error, devices) {
        if (error) {
            console.error('Error al consultar los dispositivos:', error);
            return res.status(500).json({ mensaje: 'No funciono la consulta' });
        }
        res.json(devices);
    });
}

function getDeviceById(req, res) {
    const id = Number(req.params.id);
    if (!/^\d+$/.test(req.params.id) || !Number.isSafeInteger(id) || id < 1) {
        return res.status(400).json({ mensaje: 'El id debe ser un entero positivo' });
    }

    connection.query('SELECT * FROM Devices WHERE id = ?', [id], function (error, devices) {
        if (error) {
            console.error('Error al consultar el dispositivo:', error);
            return res.status(500).json({ mensaje: 'No funciono la consulta' });
        }
        res.json(devices);
    });
}

function changeDeviceState(req, res) {
    if (req.body.id == null) {
        return res.status(409).json({ mensaje: 'No estaba el id' });
    }

    console.log(req.body.id);
    console.log(req.body.state);
    res.json({ mensaje: 'salio todo bien' });
}

module.exports = { getDevices, getDeviceById, changeDeviceState };
