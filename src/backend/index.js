const express = require('express');
const devicesRouter = require('./routes/devices');

const PORT = 3000;
const app = express();

app.use(express.json());
app.use(express.static('/home/node/app/static/'));
app.use(devicesRouter);

app.listen(PORT, function () {
    console.log('NodeJS API running correctly');
});
