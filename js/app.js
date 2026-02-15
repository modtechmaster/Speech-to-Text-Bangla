(function () {
  const modeSelect = document.getElementById("modeSelect");
  const micButton = document.getElementById("micButton");
  const micText = document.getElementById("micText");
  const statusBadge = document.getElementById("statusBadge");
  const outputText = document.getElementById("outputText");
  const copyBtn = document.getElementById("copyBtn");
  const clearBtn = document.getElementById("clearBtn");
  const downloadBtn = document.getElementById("downloadBtn");
  const audioUpload = document.getElementById("audioUpload");
  const transcribeUploadBtn = document.getElementById("transcribeUploadBtn");
  const loadingIndicator = document.getElementById("loadingIndicator");
  const messageBox = document.getElementById("messageBox");

  const speechService = new window.SpeechService();

  function showMessage(text, type = "info") {
    messageBox.className = `alert alert-${type} mt-4`;
    messageBox.textContent = text;
    messageBox.classList.remove("d-none");
  }

  function hideMessage() {
    messageBox.classList.add("d-none");
  }

  function setLoading(isLoading) {
    loadingIndicator.classList.toggle("d-none", !isLoading);
  }

  function updateStatus(listening = false, isError = false) {
    statusBadge.classList.remove("idle", "listening", "error");

    if (isError) {
      statusBadge.classList.add("error");
      statusBadge.textContent = "Status: Error";
      return;
    }

    if (listening) {
      statusBadge.classList.add("listening");
      statusBadge.textContent = "Status: Listening";
    } else {
      statusBadge.classList.add("idle");
      statusBadge.textContent = "Status: Idle";
    }
  }

  function updateMicButton(listening) {
    micButton.classList.toggle("is-listening", listening);
    micText.textContent = listening ? "Stop Listening" : "Start Listening";
  }

  function appendOrReplaceTranscript(newText) {
    if (!newText) {
      return;
    }

    outputText.value = outputText.value
      ? `${outputText.value.trim()} ${newText.trim()}`
      : newText.trim();
  }

  async function handleModeChange() {
    hideMessage();
    const selectedMode = modeSelect.value;
    speechService.setMode(selectedMode);

    if (selectedMode === "offline") {
      setLoading(true);
      const result = await speechService.initOffline();
      setLoading(false);

      if (!result.ok) {
        showMessage(result.message, "warning");
        updateStatus(false, true);
      } else {
        updateStatus(false, false);
        showMessage(result.message, "success");
      }
    } else {
      updateStatus(false, false);
      showMessage("Online mode enabled. Tap microphone to start live transcription.", "info");
    }
  }

  function handleSpeechError(message) {
    updateStatus(false, true);
    updateMicButton(false);
    showMessage(message, "danger");
  }

  micButton.addEventListener("click", () => {
    hideMessage();

    if (modeSelect.value === "offline") {
      showMessage(
        "Offline live microphone recognition requires full Vosk stream wiring. Use online mode for live speech or complete offline integration in js/speech.js.",
        "warning"
      );
      return;
    }

    if (!speechService.isListening) {
      speechService.startOnlineRecognition({
        onTranscript: appendOrReplaceTranscript,
        onStateChange: (listening) => {
          updateStatus(listening, false);
          updateMicButton(listening);
        },
        onError: handleSpeechError,
      });
    } else {
      speechService.stopOnlineRecognition();
    }
  });

  modeSelect.addEventListener("change", handleModeChange);

  transcribeUploadBtn.addEventListener("click", async () => {
    hideMessage();
    await speechService.transcribeAudioFile(audioUpload.files[0], {
      onTranscript: appendOrReplaceTranscript,
      onError: handleSpeechError,
      onLoading: setLoading,
    });
  });

  clearBtn.addEventListener("click", () => {
    outputText.value = "";
    hideMessage();
    updateStatus(false, false);
  });

  copyBtn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(outputText.value);
      showMessage("Text copied to clipboard.", "success");
    } catch (error) {
      showMessage(`Copy failed: ${error.message}`, "danger");
    }
  });

  downloadBtn.addEventListener("click", () => {
    const text = outputText.value.trim();
    if (!text) {
      showMessage("Nothing to download. Please generate text first.", "warning");
      return;
    }

    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = `bangla-transcript-${Date.now()}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
    showMessage("Text file downloaded.", "success");
  });

  handleModeChange();
})();
