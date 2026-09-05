# Fotoku Operator Guide (v1.0.0)

> **Quick, reliable field guide for running Fotoku at live events.**  
> *Fotoku — by FerikHelix*

---

## 📋 BEFORE THE EVENT (Setup & Verification)

1. **Connect Laptop to Venue Wi-Fi / Local Hotspot**:
   - Ensure the laptop has a stable IP address on the local network.
   - If venue Wi-Fi is restricted (AP isolation), turn on your mobile hotspot and connect both laptop and phone to it.

2. **Connect Camera & TV**:
   - Plug in your external USB webcam or mirrorless camera capture card.
   - Connect the TV/Monitor via HDMI as an **Extended Display**.

3. **Start Fotoku**:
   - Open terminal on the laptop and run:
     ```bash
     npm run start
     ```
   - Note the **LAN URL** (e.g. `http://192.168.0.173:4321`) and the **6-digit pairing code** printed in the terminal.

4. **Pair Admin Phone**:
   - On your smartphone, open the browser and navigate to `http://<LAN-IP>:4321/admin`.
   - Enter the pairing code shown in the laptop terminal or admin header.
   - Verify the health indicators: `SERVER: Connected`, `BOOTH: Connected`, `CAMERA: Ready`, `STORAGE: Available`.

5. **Start the Event in Admin**:
   - In the Admin Dashboard under **EVENT**, tap **[ START EVENT ]**.
   - Enter Event Title (e.g., `Wedding Sarah & Kevin`).
   - Enter optional notes (e.g., `Ballroom B, 18:00 - 22:00`).

6. **Open Customer Booth on TV**:
   - On the laptop, open a browser window and go to `http://localhost:4321/booth`.
   - Drag this browser window onto the TV screen.
   - Press **`F`** to toggle full-screen mode.

7. **Test One Complete Practice Session**:
   - Tap **START** on the booth screen.
   - Enter a test name (`Test Guest`).
   - Pick a style preset.
   - Take Photo 1, try **RETAKE**, then **KEEP**.
   - Capture remaining photos until session completes.
   - Test scanning the **WhatsApp QR Code** on the TV with your phone. Verify the prefilled message contains the session code.

8. **Test Single Export**:
   - On the Admin Phone, open the test session and tap **[ EXPORT SESSION ]** or download the 2x6 strip.

---

## 🎯 DURING THE EVENT (Live Operation)

- **Monitor Booth Health**:
  - Keep your phone's Admin Dashboard open.
  - Check the health indicators (`SERVER`, `BOOTH`, `CAMERA`, `STORAGE`).
- **Assisting Customers**:
  - Remind customers that **Spacebar** shoots on keyboard setups, or they can tap the large pink button.
  - Let customers choose between styles (`Classic Film`, `Instant`, `Vintage`, `Mono B&W`, `Luxury Gold`, `Cyber Neon`, `Borderless`).
- **Remote Reset**:
  - If a customer walks away midway through an unfinished session, tap **[ RESET BOOTH ]** in your Admin Dashboard to smoothly return the booth to the attract screen.
- **Manual WhatsApp Delivery**:
  - When a customer sends their session code (e.g. `FK-7A29`) on WhatsApp:
    1. Search the code in `/admin/sessions`.
    2. Tap **[ DOWNLOAD ]** or select photos.
    3. Tap **[ OPEN WHATSAPP ]** to reply with their high-resolution photos and 2x6 strip.
    4. Tap **[ MARK AS SENT ]** to mark the session complete.
- **DO NOT WIPE DATA**:
  - Never trigger destructive deletion during an active event.

---

## 🏁 AFTER THE EVENT (Wrap-Up & Safe Shutdown)

1. **End the Event**:
   - Open Admin Dashboard.
   - Under EVENT, tap **[ END EVENT ]**.
   - Confirm total sessions and photos captured.

2. **Export Event Backup**:
   - Tap **[ BACKUP EVENT ]** (or in Settings tap **[ EXPORT BACKUP ]**).
   - This downloads a complete archive: `<Event-Name>-Fotoku-Backup.zip`.
   - Store the ZIP file on an external USB flash drive or archive drive.

3. **Verify Archive**:
   - Open the ZIP archive on your laptop to confirm photos and `session.json` manifests are intact.

4. **Safely Close Fotoku**:
   - In the laptop terminal running the server, press `Ctrl + C` to stop the process.
   - Unplug hardware safely.
