const express = require('express');
const devicesController = require('../controllers/devices');

const router = express.Router();

router.get('/devices', devicesController.getDevices);
router.get('/devices/:id', devicesController.getDeviceById);
router.post('/devices', devicesController.createDevice);
router.patch('/devices/:id', devicesController.updateDevice);
router.delete('/devices/:id', devicesController.deleteDevice);
router.post('/cambiarEstado', devicesController.changeDeviceState);

module.exports = router;
