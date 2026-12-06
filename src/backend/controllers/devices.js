const connection = require('../mysql-connector');

const parseDeviceId = (value) => {
    const id = Number(value);
    if (!/^\d+$/.test(value) || !Number.isSafeInteger(id) || id < 1) {
        return null;
    }
    return id;
};

const getDevices = (_req, res) => {
    const sql = 'SELECT id, name, description, state, type FROM Devices ORDER BY id';

    connection.query(sql, (error, devices) => {
        if (error) {
            console.error('Error al consultar los dispositivos:', error);
            return res.status(500).json({
                mensaje: 'No se pudo consultar la lista de dispositivos'
            });
        }
        res.json(devices);
    });
};

const getDeviceById = (req, res) => {
    const id = parseDeviceId(req.params.id);

    if (id === null) {
        return res.status(400).json({ mensaje: 'El id debe ser un entero positivo' });
    }

    const sql = 'SELECT id, name, description, state, type FROM Devices WHERE id = ?';

    connection.query(sql, [id], (error, devices) => {
        if (error) {
            console.error('Error al consultar el dispositivo:', error);
            return res.status(500).json({ mensaje: 'No se pudo realizar la consulta' });
        }

        const device = devices[0]; //
        if (!device) {
            return res.status(404).json({ mensaje: 'Dispositivo no encontrado' });
        }

        res.json(device);
    });
};

const createDevice = (req, res) => {
    const { name, description, type, state = 0 } = req.body || {};
    const deviceName = typeof name === 'string' ? name.trim() : '';

    if (!deviceName || deviceName.length > 32) {
        return res.status(400).json({ mensaje: 'El nombre de dispositivo tener entre 1 y 32 caracteres' });
    }

    if (typeof description !== 'string' || description.length > 64) {
        return res.status(400).json({ mensaje: 'La descripción debe ser un texto de hasta 64 caracteres' });
    }

    if (type !== 0 && type !== 1) {
        return res.status(400).json({ mensaje: 'El tipo de dispositivo debe ser 0 o 1' });
    }

    if (state !== 0 && state !== 1) {
        return res.status(400).json({ mensaje: 'El estado de dispositivo debe ser 0 o 1' });
    }

    const sql = 'INSERT INTO Devices (name, description, state, type) VALUES (?, ?, ?, ?)';

    connection.query(sql, [deviceName, description, state, type], (error, result) => {
        if (error) {
            console.error('Error al crear el dispositivo:', error);
            return res.status(500).json({ mensaje: 'No se pudo crear el dispositivo' });
        }

        const device = { id: result.insertId, name: deviceName, description, state, type };
        res.status(201).json(device);
    });
};

const deleteDevice = (req, res) => {
    const id = parseDeviceId(req.params.id);

    if (id === null) {
        return res.status(400).json({ mensaje: 'El id debe ser un entero positivo' });
    }

    const sql = 'DELETE FROM Devices WHERE id = ?';

    connection.query(sql, [id], (error, result) => {
        if (error) {
            console.error('Error al eliminar el dispositivo:', error);
            return res.status(500).json({ mensaje: 'No se pudo eliminar el dispositivo' });
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({ mensaje: 'Dispositivo no encontrado' });
        }

        res.status(204).end();
    });
};

const changeDeviceState = (req, res) => {
    if (req.body.id == null) {
        return res.status(409).json({ mensaje: 'No estaba el id' });
    }

    console.log(req.body.id);
    console.log(req.body.state);
    res.json({ mensaje: 'salio todo bien' });
};

module.exports = { getDevices, getDeviceById, createDevice, deleteDevice, changeDeviceState };
