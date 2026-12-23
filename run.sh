#!/bin/sh

sudo rfkill unblock bluetooth
sudo hciconfig hci0 up
sudo hciconfig hci1 up

exec /home/pi/.nvm/versions/node/v16.20.2/bin/node index.js
