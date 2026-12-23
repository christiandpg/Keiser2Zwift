# Keiser2Zwift

Use your Keiser M3i bike with apps like Zwift without buying a converter. This project runs on a Raspberry Pi with 2 Bluetooth adapters: one listens for the bike, the other advertises as a standard BLE power/cadence/FTMS device that Zwift can connect to.

The Pi Zero W is supported. Two Bluetooth adapters are required — use the built-in one plus a USB dongle.

# USB Bluetooth adapters known to work

Any USB adapter with Linux/BlueZ support should work. Examples:
- https://www.amazon.com/gp/product/B0775YF36R/
- https://www.amazon.com/IOGEAR-Bluetooth-Micro-Adapter-GBU521/dp/B007GFX0PY/

# Installation

## 1. Set up the Pi

Flash **Raspberry Pi OS** (Bookworm or Bullseye, Lite is fine) to your SD card using Raspberry Pi Imager:
https://www.raspberrypi.com/software/

## 2. Add swap space (Pi Zero W only — critical)

The Pi Zero W has 512 MB RAM. Without extra swap, `npm install` will OOM while compiling native addons.

```sh
sudo dphys-swapfile swapoff
sudo nano /etc/dphys-swapfile
# Change: CONF_SWAPSIZE=100  →  CONF_SWAPSIZE=512
sudo dphys-swapfile setup
sudo dphys-swapfile swapon
```

## 3. Disable the system Bluetooth service

The project uses BlueZ directly via raw HCI sockets, which conflicts with the system daemon.

```sh
sudo systemctl stop bluetooth
sudo systemctl disable bluetooth
```

Find and move the bluetoothd binary so it can't restart:

```sh
# Find the binary location (varies by OS version):
which bluetoothd || sudo find /usr -name bluetoothd 2>/dev/null

# Move it (adjust path to match what you found above):
sudo mv /usr/libexec/bluetooth/bluetoothd /usr/libexec/bluetooth/bluetoothd.bak
# or on older Raspberry Pi OS:
# sudo mv /usr/lib/bluetooth/bluetoothd /usr/lib/bluetooth/bluetoothd.bak
```

## 4. Install system dependencies

```sh
sudo apt-get update
sudo apt-get install -y bluetooth bluez libbluetooth-dev libudev-dev libusb-dev build-essential libcap2-bin
```

## 5. Install NVM

```sh
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh | bash
```

Close and reopen your shell (or `source ~/.bashrc`) after this step.

## 6. Install Node.js 16 (ARMv6 pre-built binary)

The Pi Zero W has an ARMv6 CPU. Node 18+ has no pre-built binary for ARMv6 and will attempt to compile from source, which takes 10+ hours and ultimately **fails with an out-of-memory error** on the Pi Zero W's 512MB RAM.

Node 16 has an official pre-built ARMv6 binary and installs in seconds. It is fully compatible with this project.

First configure NVM to use the unofficial builds mirror (which hosts ARMv6 binaries):

```sh
echo "NVM_NODEJS_ORG_MIRROR=https://unofficial-builds.nodejs.org/download/release" >> ~/.bashrc
source ~/.bashrc
```

Then install Node 16:

```sh
nvm install 16
nvm use 16
nvm alias default 16
```

Verify it installed correctly:

```sh
node --version
```

You should see `v16.x.x` printed immediately.

## 7. Get the project onto the Pi

**Option A: Copy from your local machine (recommended)**

Run this command on your **Mac terminal** (not on the Pi), replacing the IP address with your Pi's IP:

```sh
scp -r /path/to/Keiser2Zwift pi@192.168.x.x:/home/pi/code/keiser
```

For example, if your project is in `~/Documents/projects/Keiser2Zwift`:

```sh
scp -r ~/Documents/projects/Keiser2Zwift pi@192.168.x.x:/home/pi/code/keiser
```

Then on the Pi:

```sh
cd /home/pi/code/keiser
```

**Option B: Clone from GitHub**

```sh
mkdir -p /home/pi/code
cd /home/pi/code
git clone https://github.com/hypermoose/Keiser2Zwift.git keiser
cd keiser
```

## 8. Install dependencies

```sh
npm install
```

This will compile native Bluetooth addons — it takes several minutes on a Pi Zero W.

## 9. Bring up both Bluetooth adapters

First unblock the Bluetooth radios (required on Raspberry Pi OS — rfkill blocks them by default):

```sh
sudo rfkill unblock bluetooth
```

Then bring up both adapters:

```sh
sudo hciconfig hci0 up
sudo hciconfig hci1 up
```

If either command returns `Operation not possible due to RF-kill`, run `rfkill list` to check the block status and make sure both show `Soft blocked: no`.

Verify both adapters are visible:

```sh
hcitool dev
```

You should see two `hciX` entries.

## 10. Run

`sudo` uses a restricted PATH that doesn't include nvm's node/npm, so `sudo npm start` will fail with `command not found`. Use this instead:

```sh
sudo env PATH=$PATH $(which node) index.js
```

You should see log output indicating it is scanning for an M3/M3i. Wake your bike and pedal a few strokes. Once it locks onto the bike you'll see cadence/power data logged.

## 11. Connect in Zwift

Open Zwift → search for the Power source named `KeiserM3-<bike id>`. Also connect the Cadence sensor with the same name. Enjoy your ride.

---

## Running without root/sudo

Grant the node binary raw Bluetooth access so you can run without `sudo`:

```sh
sudo setcap cap_net_raw+eip $(eval readlink -f `which node`)
```

Then start with:

```sh
npm start
```

> **Note:** You must re-run this `setcap` command any time you reinstall or switch Node.js versions.

---

## Setting up to always run at boot

1. Edit [keiser.service](keiser.service) and verify the `WorkingDirectory` and `ExecStart` paths match where you cloned the repo.

2. Find the full path to `node` and update `run.sh` if needed:
   ```sh
   which node
   ```

3. Copy the service file and enable it:
   ```sh
   sudo cp keiser.service /etc/systemd/system
   sudo systemctl daemon-reload
   sudo systemctl enable keiser
   sudo systemctl start keiser
   ```

4. Verify it started:
   ```sh
   systemctl status keiser
   ```

5. Reboot and confirm it auto-starts:
   ```sh
   sudo reboot
   # after reboot:
   systemctl status keiser
   ```

---

## Issues with USB adapters at system boot

Several users have reported that one adapter isn't recognized at boot. See the workaround in [issue #2](https://github.com/hypermoose/Keiser2Zwift/issues/2).

---

## Thanks

Built on top of these great projects:
- [@stoprocent/bleno](https://github.com/stoprocent/bleno)
- [@stoprocent/noble](https://github.com/stoprocent/noble)
- [KettlerUSB2BLE](https://github.com/360manu/kettlerUSB2BLE)
