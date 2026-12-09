const connection = require('../mysql-connector');

/**
 * Sends the list of devices as JSON, ordered by ID.
 * @param {import('express').Request} _req - Unused Express request.
 * @param {import('express').Response} res - Express response.
 */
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

/**
 * Sends the device as JSON or responds with 404 if the ID does not exist.
 * @param {import('express').Request} req - Request with the device ID in the route parameters.
 * @param {import('express').Response} res - Express response.
 */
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

/**
 * Creates a device and responds with 201 and the saved device.
 * @param {import('express').Request} req - Request with name, description, type, and optional numeric state in the body. State accepts 0 or 1 and defaults to 0.
 * @param {import('express').Response} res - Express response.
 */
const createDevice = (req, res) => {
    const body = req.body || {};
    const { name, description, type, state = 0 } = body;
    
    const deviceName = normalizeDeviceName(name);
    const validationError = validateDeviceFields({
        ...body,
        name: deviceName,
        description,
        type,
        state
    });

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

/**
 * Updates the supplied device fields and responds with 204 when the ID exists.
 * @param {import('express').Request} req - Request with the device ID in the route parameters and at least one field to update in the body.
 * @param {import('express').Response} res - Express response.
 */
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

/**
 * Deletes the device and responds with 204, or 404 if the ID does not exist.
 * @param {import('express').Request} req - Request with the device ID in the route parameters.
 * @param {import('express').Response} res - Express response.
 */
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

/**
 * Device validation helpers
 */

/**
 * Trims whitespace from a device name before validation.
 * @param {*} name - Name supplied in the request body.
 * @returns {string} The trimmed name, or an empty string if the input is not a string.
 */
const normalizeDeviceName = (name) => {
    return typeof name === 'string' ? name.trim() : '';
}

/**
 * Validates each supplied field against the device field rules.
 * @param {Object<string, *>} fields - Device field names and their proposed values.
 * @returns {?string} The first validation error message, or null if all fields are valid.
 */
const validateDeviceFields = (fields) => {
    for (const [field, value] of Object.entries(fields)) {
        const rule = deviceFieldRules.get(field);
        if (!rule) {
            return 'Solo se admiten los campos name, description, type y state';
        }
        if (!rule.isValid(value)) {
            return rule.message;
        }
    }
    return null;
};

/**
 * Parses a positive, safe integer from a decimal route parameter.
 * @param {string} value - Device ID supplied in the route.
 * @returns {?number} The parsed ID, or null if the parameter is invalid.
 */
const parseDeviceId = (value) => {
    const id = Number(value);
    if (!/^\d+$/.test(value) || !Number.isSafeInteger(id) || id < 1) {
        return null;
    }
    return id;
};

/**
 * Maps accepted device fields to their validators and error messages.
 */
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
    deleteDevice
};
