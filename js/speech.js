(function () {
  class SpeechService {
    constructor() {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      this.supportsWebSpeech = Boolean(SpeechRecognition);
      this.supportsVosk = Boolean(window.Vosk);

      this.SpeechRecognition = SpeechRecognition;
      this.recognition = null;
      this.isListening = false;
      this.currentMode = "online";
      this.voskReady = false;
      this.voskModel = null;
    }

    setMode(mode) {
      this.currentMode = mode;
    }

    async initOffline() {
      if (!this.supportsVosk) {
        return {
          ok: false,
          message:
            "Offline engine is not available in this build. Please add Vosk browser scripts and model files in models/vosk-model.",
        };
      }

      if (this.voskReady) {
        return { ok: true, message: "Offline engine ready." };
      }

      try {
        // Placeholder flow for Vosk integration.
        // Real usage requires loading model assets and creating recognizer instances.
        this.voskModel = await window.Vosk.createModel("models/vosk-model");
        this.voskReady = true;
        return { ok: true, message: "Offline engine initialized successfully." };
      } catch (error) {
        return {
          ok: false,
          message: `Failed to initialize offline engine: ${error.message}`,
        };
      }
    }

    startOnlineRecognition(handlers) {
      if (!this.supportsWebSpeech) {
        handlers.onError("Web Speech API is not supported in this browser.");
        return;
      }

      this.recognition = new this.SpeechRecognition();
      this.recognition.lang = "bn-BD";
      this.recognition.interimResults = true;
      this.recognition.continuous = true;

      this.recognition.onstart = () => {
        this.isListening = true;
        handlers.onStateChange(true);
      };

      this.recognition.onerror = (event) => {
        handlers.onError(`Speech recognition error: ${event.error}`);
      };

      this.recognition.onend = () => {
        this.isListening = false;
        handlers.onStateChange(false);
      };

      this.recognition.onresult = (event) => {
        let transcript = "";
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          transcript += event.results[i][0].transcript;
        }
        handlers.onTranscript(transcript);
      };

      this.recognition.start();
    }

    stopOnlineRecognition() {
      if (this.recognition && this.isListening) {
        this.recognition.stop();
      }
    }

    async transcribeAudioFile(file, handlers) {
      if (!file) {
        handlers.onError("Please select an audio file first.");
        return;
      }

      // Browser-based file transcription is limited with Web Speech API.
      if (this.currentMode === "offline" && this.voskReady) {
        handlers.onLoading(true);
        try {
          // Placeholder: full decoding pipeline requires worker + audio decoding + Vosk recognizer feed.
          // Here we provide a clear message for next-step integration.
          handlers.onTranscript(
            "[Offline model detected] File transcription pipeline is ready for integration. Add worker-based WAV decoding and pass PCM chunks to Vosk recognizer for full output."
          );
          handlers.onLoading(false);
        } catch (error) {
          handlers.onLoading(false);
          handlers.onError(`Unable to process file: ${error.message}`);
        }
        return;
      }

      handlers.onError(
        "Direct audio file transcription is not supported by Web Speech API in most browsers. Switch to Offline mode with Vosk integration for best results."
      );
    }
  }

  window.SpeechService = SpeechService;
})();
