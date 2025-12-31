// Voice to Text Application
class VoiceToText {
    constructor() {
        this.recognition = null;
        this.synthesis = window.speechSynthesis;
        this.isRecording = false;
        this.isSpeaking = false;
        this.finalTranscript = '';
        this.voices = [];
        
        this.initElements();
        this.initSpeechRecognition();
        this.initTextToSpeech();
        this.attachEventListeners();
    }

    initElements() {
        this.micButton = document.getElementById('micButton');
        this.micStatus = document.querySelector('.mic-status');
        this.languageSelect = document.getElementById('language');
        this.continuousCheckbox = document.getElementById('continuous');
        this.interimCheckbox = document.getElementById('interimResults');
        this.interimText = document.getElementById('interimText');
        this.finalText = document.getElementById('finalText');
        this.wordCount = document.getElementById('wordCount');
        this.charCount = document.getElementById('charCount');
        this.playButton = document.getElementById('playButton');
        this.copyButton = document.getElementById('copyButton');
        this.downloadButton = document.getElementById('downloadButton');
        this.clearButton = document.getElementById('clearButton');
        this.toast = document.getElementById('toast');
        
        // Voice settings
        this.voiceSelect = document.getElementById('voiceSelect');
        this.voiceCount = document.getElementById('voiceCount');
        this.rateControl = document.getElementById('rateControl');
        this.rateValue = document.getElementById('rateValue');
        this.pitchControl = document.getElementById('pitchControl');
        this.pitchValue = document.getElementById('pitchValue');
        this.volumeControl = document.getElementById('volumeControl');
        this.volumeValue = document.getElementById('volumeValue');
    }

    initSpeechRecognition() {
        // Check browser support
        if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
            this.showToast('عذراً، متصفحك لا يدعم التعرف على الصوت. يرجى استخدام Chrome أو Edge.', 'error');
            this.micButton.disabled = true;
            return;
        }

        // Initialize Speech Recognition
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        this.recognition = new SpeechRecognition();
        
        this.updateRecognitionSettings();
        this.setupRecognitionHandlers();
    }

    updateRecognitionSettings() {
        if (!this.recognition) return;

        this.recognition.continuous = this.continuousCheckbox.checked;
        this.recognition.interimResults = this.interimCheckbox.checked;
        this.recognition.lang = this.languageSelect.value;
        this.recognition.maxAlternatives = 1;
    }

    setupRecognitionHandlers() {
        // Start event
        this.recognition.onstart = () => {
            this.isRecording = true;
            this.updateUI('recording');
            console.log('Speech recognition started');
        };

        // Result event
        this.recognition.onresult = (event) => {
            let interimTranscript = '';
            
            for (let i = event.resultIndex; i < event.results.length; i++) {
                const transcript = event.results[i][0].transcript;
                
                if (event.results[i].isFinal) {
                    this.finalTranscript += transcript + ' ';
                } else {
                    interimTranscript += transcript;
                }
            }

            this.updateText(interimTranscript);
        };

        // Error event
        this.recognition.onerror = (event) => {
            console.error('Speech recognition error:', event.error);
            
            let errorMessage = 'حدث خطأ في التعرف على الصوت';
            
            switch(event.error) {
                case 'no-speech':
                    errorMessage = 'لم يتم اكتشاف أي صوت. يرجى المحاولة مرة أخرى.';
                    break;
                case 'audio-capture':
                    errorMessage = 'لم يتم العثور على ميكروفون. تحقق من إعدادات الصوت.';
                    break;
                case 'not-allowed':
                    errorMessage = 'الإذن مرفوض. يرجى السماح بالوصول إلى الميكروفون.';
                    break;
                case 'network':
                    errorMessage = 'خطأ في الشبكة. تحقق من اتصالك بالإنترنت.';
                    break;
            }
            
            this.showToast(errorMessage, 'error');
            this.stopRecording();
        };

        // End event
        this.recognition.onend = () => {
            if (this.isRecording && this.continuousCheckbox.checked) {
                // Restart if continuous mode is on
                try {
                    this.recognition.start();
                } catch (e) {
                    console.error('Failed to restart recognition:', e);
                    this.stopRecording();
                }
            } else {
                this.stopRecording();
            }
        };
    }

    initTextToSpeech() {
        // Check browser support
        if (!this.synthesis) {
            this.showToast('عذراً، متصفحك لا يدعم تشغيل الصوت', 'error');
            this.playButton.disabled = true;
            return;
        }

        // Load voices
        this.loadVoices();
        
        // Chrome loads voices asynchronously
        if (this.synthesis.onvoiceschanged !== undefined) {
            this.synthesis.onvoiceschanged = () => this.loadVoices();
        }
    }

    loadVoices() {
        this.voices = this.synthesis.getVoices();
        this.voiceSelect.innerHTML = '';
        
        if (this.voices.length === 0) {
            this.voiceSelect.innerHTML = '<option value="">لا توجد أصوات متاحة</option>';
            this.voiceCount.textContent = '';
            return;
        }

        // Group voices by language
        const arabicVoices = this.voices.filter(v => v.lang.startsWith('ar'));
        const englishVoices = this.voices.filter(v => v.lang.startsWith('en'));
        const otherVoices = this.voices.filter(v => !v.lang.startsWith('ar') && !v.lang.startsWith('en'));

        // Update voice count
        if (arabicVoices.length > 0) {
            this.voiceCount.textContent = `(${arabicVoices.length} صوت عربي متاح ✓)`;
            this.voiceCount.style.color = 'var(--success-color)';
        } else {
            this.voiceCount.textContent = '(لا توجد أصوات عربية - راجع التعليمات أعلاه)';
            this.voiceCount.style.color = 'var(--warning-color)';
        }

        // Add Arabic voices FIRST
        if (arabicVoices.length > 0) {
            const arabicGroup = document.createElement('optgroup');
            arabicGroup.label = '🇸🇦 أصوات عربية (Arabic Voices)';
            arabicVoices.forEach((voice) => {
                const option = document.createElement('option');
                option.value = this.voices.indexOf(voice);
                const quality = voice.localService ? '📱 محلي' : '☁️ سحابي';
                option.textContent = `${voice.name} (${voice.lang}) - ${quality}`;
                arabicGroup.appendChild(option);
            });
            this.voiceSelect.appendChild(arabicGroup);
        } else {
            // Add a hint option if no Arabic voices
            const hintOption = document.createElement('option');
            hintOption.value = '-1';
            hintOption.textContent = '⚠️ لا توجد أصوات عربية - راجع التعليمات أعلاه';
            hintOption.disabled = true;
            hintOption.style.color = '#f59e0b';
            hintOption.style.fontWeight = 'bold';
            this.voiceSelect.appendChild(hintOption);
        }

        // Add English voices
        if (englishVoices.length > 0) {
            const englishGroup = document.createElement('optgroup');
            englishGroup.label = '🇬🇧 English Voices';
            englishVoices.forEach((voice) => {
                const option = document.createElement('option');
                option.value = this.voices.indexOf(voice);
                const quality = voice.localService ? '📱 Local' : '☁️ Cloud';
                option.textContent = `${voice.name} (${voice.lang}) - ${quality}`;
                englishGroup.appendChild(option);
            });
            this.voiceSelect.appendChild(englishGroup);
        }

        // Add other voices
        if (otherVoices.length > 0) {
            const otherGroup = document.createElement('optgroup');
            otherGroup.label = '🌍 أصوات أخرى (Other Voices)';
            otherVoices.forEach((voice) => {
                const option = document.createElement('option');
                option.value = this.voices.indexOf(voice);
                const quality = voice.localService ? '📱' : '☁️';
                option.textContent = `${voice.name} (${voice.lang}) - ${quality}`;
                otherGroup.appendChild(option);
            });
            this.voiceSelect.appendChild(otherGroup);
        }

        // Select first Arabic voice if available, otherwise first voice
        if (arabicVoices.length > 0) {
            this.voiceSelect.value = this.voices.indexOf(arabicVoices[0]);
        } else if (this.voices.length > 0) {
            this.voiceSelect.value = 0;
        }

        // Log available voices to console for debugging
        console.log('📢 Available voices:', this.voices.length);
        console.log('🇸🇦 Arabic voices:', arabicVoices.length);
        if (arabicVoices.length > 0) {
            console.log('Arabic voices list:', arabicVoices.map(v => `${v.name} (${v.lang})`));
        }
    }

    attachEventListeners() {
        // Microphone button
        this.micButton.addEventListener('click', () => {
            if (this.isRecording) {
                this.stopRecording();
            } else {
                this.startRecording();
            }
        });

        // Settings change
        this.languageSelect.addEventListener('change', () => {
            this.updateRecognitionSettings();
            if (this.isRecording) {
                this.recognition.stop();
                setTimeout(() => this.startRecording(), 300);
            }
        });

        this.continuousCheckbox.addEventListener('change', () => {
            this.updateRecognitionSettings();
        });

        this.interimCheckbox.addEventListener('change', () => {
            this.updateRecognitionSettings();
        });

        // Control buttons
        this.playButton.addEventListener('click', () => this.toggleSpeech());
        this.copyButton.addEventListener('click', () => this.copyText());
        this.downloadButton.addEventListener('click', () => this.downloadText());
        this.clearButton.addEventListener('click', () => this.clearText());

        // Voice settings
        this.rateControl.addEventListener('input', (e) => {
            this.rateValue.textContent = e.target.value;
        });

        this.pitchControl.addEventListener('input', (e) => {
            this.pitchValue.textContent = e.target.value;
        });

        this.volumeControl.addEventListener('input', (e) => {
            const percentage = Math.round(e.target.value * 100);
            this.volumeValue.textContent = `${percentage}%`;
        });

        // Text editing
        this.finalText.addEventListener('input', () => {
            this.finalTranscript = this.finalText.textContent;
            this.updateStats();
        });

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            // Ctrl/Cmd + Space to toggle recording
            if ((e.ctrlKey || e.metaKey) && e.code === 'Space') {
                e.preventDefault();
                this.micButton.click();
            }
            // Ctrl/Cmd + Enter to play/pause speech
            if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                e.preventDefault();
                this.playButton.click();
            }
            // Ctrl/Cmd + C to copy (when not in text area)
            if ((e.ctrlKey || e.metaKey) && e.key === 'c' && document.activeElement !== this.finalText) {
                e.preventDefault();
                this.copyText();
            }
        });
    }

    toggleSpeech() {
        if (this.isSpeaking) {
            this.stopSpeech();
        } else {
            this.startSpeech();
        }
    }

    startSpeech() {
        const text = this.finalTranscript.trim();
        
        if (!text) {
            this.showToast('لا يوجد نص للقراءة', 'error');
            return;
        }

        if (!this.synthesis) {
            this.showToast('تشغيل الصوت غير متاح', 'error');
            return;
        }

        // Stop any ongoing speech
        this.synthesis.cancel();

        // Create speech utterance
        const utterance = new SpeechSynthesisUtterance(text);
        
        // Set voice
        const selectedVoiceIndex = parseInt(this.voiceSelect.value);
        if (selectedVoiceIndex >= 0 && this.voices[selectedVoiceIndex]) {
            utterance.voice = this.voices[selectedVoiceIndex];
        }

        // Set parameters
        utterance.rate = parseFloat(this.rateControl.value);
        utterance.pitch = parseFloat(this.pitchControl.value);
        utterance.volume = parseFloat(this.volumeControl.value);

        // Event handlers
        utterance.onstart = () => {
            this.isSpeaking = true;
            this.playButton.classList.add('playing');
        };

        utterance.onend = () => {
            this.isSpeaking = false;
            this.playButton.classList.remove('playing');
        };

        utterance.onerror = (event) => {
            console.error('Speech error:', event);
            this.isSpeaking = false;
            this.playButton.classList.remove('playing');
            this.showToast('حدث خطأ في تشغيل الصوت', 'error');
        };

        // Start speaking
        this.synthesis.speak(utterance);
        this.showToast('جاري تشغيل النص...', 'success');
    }

    stopSpeech() {
        if (this.synthesis) {
            this.synthesis.cancel();
            this.isSpeaking = false;
            this.playButton.classList.remove('playing');
            this.showToast('تم إيقاف التشغيل', 'success');
        }
    }

    startRecording() {
        if (!this.recognition) {
            this.showToast('التعرف على الصوت غير متاح', 'error');
            return;
        }

        try {
            this.updateRecognitionSettings();
            this.recognition.start();
        } catch (e) {
            console.error('Failed to start recognition:', e);
            this.showToast('فشل بدء التسجيل. يرجى المحاولة مرة أخرى.', 'error');
        }
    }

    stopRecording() {
        if (this.recognition && this.isRecording) {
            this.recognition.stop();
        }
        this.isRecording = false;
        this.updateUI('stopped');
        this.interimText.textContent = '';
    }

    updateUI(state) {
        if (state === 'recording') {
            this.micButton.classList.add('recording');
            this.micStatus.textContent = 'جاري التسجيل... انقر للإيقاف';
            this.micButton.setAttribute('aria-label', 'أوقف التسجيل');
        } else {
            this.micButton.classList.remove('recording');
            this.micStatus.textContent = 'انقر للبدء';
            this.micButton.setAttribute('aria-label', 'ابدأ التسجيل');
        }
    }

    updateText(interimTranscript) {
        // Update interim text
        this.interimText.textContent = interimTranscript;
        
        // Update final text
        this.finalText.textContent = this.finalTranscript;
        
        // Update statistics
        this.updateStats();
        
        // Scroll to bottom
        this.finalText.scrollTop = this.finalText.scrollHeight;
    }

    updateStats() {
        const text = this.finalTranscript.trim();
        const words = text ? text.split(/\s+/).length : 0;
        const chars = text.length;
        
        this.wordCount.textContent = words;
        this.charCount.textContent = chars;
    }

    copyText() {
        const text = this.finalTranscript.trim();
        
        if (!text) {
            this.showToast('لا يوجد نص للنسخ', 'error');
            return;
        }

        navigator.clipboard.writeText(text).then(() => {
            this.showToast('تم نسخ النص بنجاح! ✓', 'success');
        }).catch(err => {
            console.error('Failed to copy:', err);
            this.showToast('فشل نسخ النص', 'error');
        });
    }

    downloadText() {
        const text = this.finalTranscript.trim();
        
        if (!text) {
            this.showToast('لا يوجد نص للتحميل', 'error');
            return;
        }

        const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `voice-transcript-${Date.now()}.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        this.showToast('تم تحميل النص بنجاح! ✓', 'success');
    }

    clearText() {
        if (!this.finalTranscript.trim()) {
            this.showToast('النص فارغ بالفعل', 'error');
            return;
        }

        if (confirm('هل أنت متأكد من حذف كل النص؟')) {
            // Stop speech if playing
            if (this.isSpeaking) {
                this.stopSpeech();
            }
            
            this.finalTranscript = '';
            this.finalText.textContent = '';
            this.interimText.textContent = '';
            this.updateStats();
            this.showToast('تم مسح النص بنجاح! ✓', 'success');
        }
    }

    showToast(message, type = 'success') {
        this.toast.textContent = message;
        this.toast.className = `toast ${type}`;
        
        // Show toast
        setTimeout(() => {
            this.toast.classList.add('show');
        }, 100);
        
        // Hide toast after 3 seconds
        setTimeout(() => {
            this.toast.classList.remove('show');
        }, 3100);
    }
}

// Initialize application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    const app = new VoiceToText();
    
    // Show welcome message
    setTimeout(() => {
        app.showToast('مرحباً! انقر على زر الميكروفون للبدء', 'success');
    }, 500);
});

