# ScreenArc 🎬

<div align="center">
  <img src="https://raw.githubusercontent.com/tamnguyenvan/screenarc/main/docs/assets/small-banner.png" alt="ScreenArc Banner">
</div>

<div align="center">
  <img src="https://img.shields.io/github/v/release/tamnguyenvan/screenarc?style=for-the-badge" alt="Latest Release" />
  <img src="https://img.shields.io/github/license/tamnguyenvan/screenarc?style=for-the-badge" alt="License" />
  <img src="https://img.shields.io/github/downloads/tamnguyenvan/screenarc/total?style=for-the-badge&color=green" alt="Total Downloads" />
</div>

<div align="center">
  <h3>✨ Create cinematic screen recordings with automatic pan-and-zoom effects ✨</h3>
</div>

**ScreenArc** is a smart screen recording and editing tool that makes professional video creation effortless. It automatically tracks your mouse movements and clicks, creating smooth cinematic animations that keep viewers focused on what matters. **No manual keyframing needed!**

Perfect for developers, educators, and content creators who want to produce stunning tutorials, demos, and presentations.

## 🎥 Demo

<!-- Example comment. For centralization, keep the original repository.
![Demo Video](https://github.com/extencil/screenarc/blob/main/docs/assets/screenarc-demo.gif?raw=true)
-->

![Demo Video](https://github.com/tamnguyenvan/screenarc/blob/main/docs/assets/screenarc-demo.gif?raw=true)

---

## ⭐ Features

- 🎥 **Flexible Capture**: Record your full screen, a specific window, or a custom area with seamless multi-monitor support.
- 👤 **Webcam Overlay**: Add a personal touch by including your webcam feed in the recording.
- 🎬 **Cinematic Mouse Tracking**: Automatically generates smooth pan-and-zoom effects that follow your mouse clicks, keeping the action front and center.
- 🎨 **Powerful Editor**: A visual timeline to easily trim clips, customize frames, backgrounds (colors, gradients, wallpapers), shadows, and more.
- 📏 **Instant Aspect Ratios**: Switch between 16:9 (YouTube), 9:16 (Shorts/TikTok), and 1:1 (Instagram) with a single click.
- 💾 **Preset System**: Save your favorite styles and apply them instantly to future projects for a consistent look.
- 📤 **High-Quality Export**: Export MP4 or GIF files with resolution options up to 4K UHD.

### Export a 4K video at 60 FPS

1. Open a recording in the editor. Select **16:9** for 3840 × 2160 output.
2. Open **Export**, select **MP4 (Video)**, then choose **4K UHD (2160p)** and **60 FPS**.
3. Choose an output file and start the export.

The default is 1080p at 30 FPS. Other aspect ratios use the selected height and calculate the width from the project ratio. Lower-resolution footage is upscaled. At 60 FPS, slower sources can repeat frames while cursor effects and zooms animate at the output rate. Higher resolutions require more memory and processing time.

---

## 🚀 Installation

Grab the latest version for your OS from the [**Releases Page**](https://github.com/tamnguyenvan/screenarc/releases/latest).

### 🐧 Linux Instructions

#### Prerequisites

Check your session with `echo "$XDG_SESSION_TYPE"`.

- **X11** supports full-screen and area recording.
- **Wayland** uses PipeWire and the desktop screen sharing portal. Install the portal backend for your desktop environment. Click **Record**, select a display in the system prompt, and approve sharing. Area capture is disabled on Wayland.
- **FFmpeg** must be executable. If the bundled Linux binary is missing or lacks execute permission, ScreenArc uses `ffmpeg` from your `PATH`. Run `ffmpeg -version` to check the system installation.

#### Installation Steps

1. **Download** the latest AppImage:

   ```bash
   wget https://github.com/tamnguyenvan/screenarc/releases/latest/download/ScreenArc-*-linux-x64.AppImage
   ```

2. **Make it executable**:

   ```bash
   chmod +x ScreenArc-*-linux-x64.AppImage
   ```

3. **Run ScreenArc**:
   - Double-click the file in your file manager, or
   - Run from terminal:
     ```bash
     ./ScreenArc-*-linux-x64.AppImage
     ```

#### Troubleshooting

- If you get permission errors, ensure the file is executable
- For AppImage issues, try running with `--no-sandbox` flag

### 🪟 Windows Instructions

#### Security Notice

> **🔒 Important:** As a new open-source project, we don't have a code signing certificate yet. You may see security warnings during installation.
>
> **To proceed safely:**
>
> - In your browser, click "Keep" or "Keep anyway" when downloading
> - On the SmartScreen prompt, click "More info" → "Run anyway"
>
> Our code is [fully open source](https://github.com/tamnguyenvan/screenarc) for your review.

#### Installation Steps

1. **Download** the latest Windows installer:
   - Visit our [Releases Page](https://github.com/tamnguyenvan/screenarc/releases/latest)
   - Download the `ScreenArc-*-Setup.exe` file

2. **Run the installer**:
   - Locate the downloaded file (usually in your `Downloads` folder)
   - Double-click to start the installation
   - Follow the on-screen instructions

### 🍏 macOS Instructions

#### Security Notice

> **🔒 Important:** As a new open-source project, we don't have a code signing certificate yet. You'll need to authorize the app to run on your Mac.
>
> **To proceed safely:**
>
> 1. After downloading and attempting to open the app, you'll see a security warning
> 2. Close the warning dialog
> 3. Open System Settings > Privacy & Security
> 4. Scroll down to the "Security" section
> 5. Click "Open Anyway" next to the warning about ScreenArc
> 6. Click "Open" in the confirmation dialog
>
> Our code is [fully open source](https://github.com/tamnguyenvan/screenarc) for your review

#### Installation Steps

1. **Download** the appropriate macOS package for your system:
   - Visit our [Releases Page](https://github.com/tamnguyenvan/screenarc/releases/latest)
   - For Apple Silicon (M1/M2/M3) Macs: Download `ScreenArc-*-arm64.dmg`
   - For Intel Macs: Download `ScreenArc-*-x64.dmg`

2. **Install ScreenArc**:
   - Open the downloaded `.dmg` file
   - Drag the ScreenArc app to your Applications folder
   - Open from Launchpad or Applications folder

---

## 🛠️ Tech Stack

- **⚡ Core Framework**: Electron, Vite, TypeScript
- **💅 Frontend**: React, TailwindCSS
- **📦 State Management**: Zustand with Immer & Zundo (for undo/redo)
- **🎥 Backend & Video Processing**: Node.js, FFmpeg

---

## 🔧 Development Setup Guide

### Prerequisites

- **Linux:** See the [Linux prerequisites](#prerequisites) for X11 and Wayland capture.
- **Windows:**
  1.  Install [Build Tools for Visual Studio 2022](https://visualstudio.microsoft.com/visual-cpp-build-tools/) with the "Desktop development with C++" workload.
  2.  Install [Python 3.8](https://www.python.org/downloads/release/python-3810/) and add it to your PATH.
- **macOS:**
  1. Install [Xcode Command Line Tools](https://developer.apple.com/xcode/resources/)
  2. Install [Python 3.8](https://www.python.org/downloads/release/python-3810/) and add it to your PATH.

### Setup Steps

1.  **Clone the repo:**
    ```bash
    git clone https://github.com/tamnguyenvan/screenarc.git
    cd screenarc
    ```
2.  **Install dependencies:**
    ```bash
    npm ci
    ```
3.  **Set up FFmpeg:**
    - Linux developers can use a system installation with libx264 support. For a bundled build, download the appropriate FFmpeg executable from [screenarc-assets](https://github.com/tamnguyenvan/screenarc-assets/releases/tag/v0.0.1) and place it in the `binaries/[os]` directory.

    ```bash
    # Linux
    wget https://github.com/tamnguyenvan/screenarc-assets/releases/download/v0.0.1/ffmpeg-linux-x64 -O binaries/linux/ffmpeg
    chmod +x binaries/linux/ffmpeg

    # macOS (Apple Silicon)
    wget https://github.com/tamnguyenvan/screenarc-assets/releases/download/v0.0.1/ffmpeg-darwin-arm64 -O binaries/darwin/ffmpeg-arm64
    chmod +x binaries/darwin/ffmpeg-arm64

    # macOS (Intel)
    wget https://github.com/tamnguyenvan/screenarc-assets/releases/download/v0.0.1/ffmpeg-darwin-x64 -O binaries/darwin/ffmpeg-x64
    chmod +x binaries/darwin/ffmpeg-x64

    # Windows
    wget https://github.com/tamnguyenvan/screenarc-assets/releases/download/v0.0.1/ffmpeg.exe -O binaries/windows/ffmpeg.exe
    ```

4.  **Run in development mode:**
    ```bash
    npm run dev
    ```

## 🤝 Contributing

A huge thank you to everyone who has contributed to making ScreenArc better!

<a href="https://github.com/tamnguyenvan/screenarc/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=tamnguyenvan/screenarc" />
</a>

<br/>

---

## 🙏 Acknowledgements

ScreenArc stands on the shoulders of giants. This project would not be possible without the incredible work of the open-source community. A special thank you to the authors and maintainers of these key libraries & tools that handle low-level system interactions:

- [global-mouse-events](https://github.com/xanderfrangos/global-mouse-events): Mouse event listener on Windows
- [node-x11](https://github.com/sidorares/node-x11): X11 Node.js binding
- [Cursorful](https://cursorful.com/): I borrowed the Timeline design idea from them.

---

## 📜 License

This project is licensed under the [GPL-3.0 License](LICENSE).
