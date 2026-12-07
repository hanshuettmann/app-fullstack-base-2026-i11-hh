const connection = require('../mysql-connector');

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
    const deviceName = normalizeDeviceName(name);
    const validationError = validateDeviceFields({ name: deviceName, description, type, state });

    if (validationError) {
        return res.status(400).json({ mensaje: validationError });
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

const updateDevice = (req, res) => {
    const id = parseDeviceId(req.params.id);

    if (id === null) {
        return res.status(400).json({ mensaje: 'El id debe ser un entero positivo' });
    }

    const { body } = req;
    if (!body || typeof body !== 'object' || Object.keys(body).length === 0) {
        return res.status(400).json({ mensaje: 'El cuerpo debe ser un objeto con al menos un campo para actualizar' });
    }

    const changes = { ...body };
    if (Object.prototype.hasOwnProperty.call(changes, 'name')) {
        changes.name = normalizeDeviceName(changes.name);
    }

    const validationError = validateDeviceFields(changes);
    if (validationError) {
        return res.status(400).json({ mensaje: validationError });
    }

    const assignments = Object.keys(changes).map((field) => `${field} = ?`).join(', ');
    const sql = `UPDATE Devices SET ${assignments} WHERE id = ?`;
    const values = Object.values(changes);

    connection.query(sql, [...values, id], (error, result) => {
        if (error) {
            console.error('Error al actualizar el dispositivo:', error);
            return res.status(500).json({ mensaje: 'No se pudo actualizar el dispositivo' });
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({ mensaje: 'Dispositivo no encontrado' });
        }

        res.status(204).end();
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

const normalizeDeviceName = (name) => {
    return typeof name === 'string' ? name.trim() : '';
}

const validateDeviceFields = (fields) => {
    for (const [field, value] of Object.entries(fields)) {
        const rule = deviceFieldRules.get(field);
        if (!rule) {
            return 'Solo se pueden actualizar name, description, type o state';
        }
        if (!rule.isValid(value)) {
            return rule.message;
        }
    }
    return null;
};

const parseDeviceId = (value) => {
    const id = Number(value);
    if (!/^\d+$/.test(value) || !Number.isSafeInteger(id) || id < 1) {
        return null;
    }
    return id;
};

const deviceFieldRules = new Map([
    ['name', {
        isValid: (value) => typeof value === 'string' && value.length >= 1 && value.length <= 32,
        message: 'El nombre del dispositivo debe tener entre 1 y 32 caracteres'
    }],
    ['description', {
        isValid: (value) => typeof value === 'string' && value.length <= 64,
        message: 'La descripción debe ser un texto de hasta 64 caracteres'
    }],
    ['type', {
        isValid: (value) => value === 0 || value === 1,
        message: 'El tipo de dispositivo debe ser 0 o 1'
    }],
    ['state', {
        isValid: (value) => value === 0 || value === 1,
        message: 'El estado de dispositivo debe ser 0 o 1'
    }]
]);

module.exports = {
    getDevices,
    getDeviceById,
    createDevice,
    updateDevice,
    deleteDevice,
    changeDeviceState
};
