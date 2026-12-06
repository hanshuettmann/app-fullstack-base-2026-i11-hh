const express = require('express');
const devicesController = require('../controllers/devices');

const router = express.Router();

router.get('/devices', devicesController.getDevices);
router.get('/devices/:id', devicesController.getDeviceById);
router.post('/cambiarEstado', devicesController.changeDeviceState);

module.exports = router;
