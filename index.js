class DictionaryApp {
    constructor() {
        this.searchInput = document.getElementById('searchInput');
        this.searchBtn = document.getElementById('searchBtn');
        this.loading = document.getElementById('loading');
        this.errorMessage = document.getElementById('errorMessage');
        this.results = document.getElementById('results');
        this.noResults = document.getElementById('noResults');
        this.wordTitle = document.getElementById('wordTitle');
        this.playAudio = document.getElementById('playAudio');
        this.phonetic = document.getElementById('phonetic');
        this.meanings = document.getElementById('meanings');
        this.examples = document.getElementById('examples');
        this.examplesList = document.getElementById('examplesList');
        this.searchSuggestions = document.getElementById('searchSuggestions');
        
        this.currentAudioUrl = null;
        this.debounceTimer = null;
        
        this.init();
    }
    
    init() {
        this.bindEvents();
        this.showNoResults();
    }
    
    bindEvents() {
        this.searchBtn.addEventListener('click', () => this.handleSearch());
        this.searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.handleSearch();
            }
        });
        
        this.searchInput.addEventListener('input', (e) => {
            clearTimeout(this.debounceTimer);
            this.debounceTimer = setTimeout(() => {
                this.handleInputChange(e.target.value);
            }, 300);
        });
        
        this.playAudio.addEventListener('click', () => {
            if (this.currentAudioUrl) {
                this.playPronunciation();
            }
        });
        
        // Close suggestions when clicking outside
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.search-section')) {
                this.hideSuggestions();
            }
        });
    }
    
    handleInputChange(value) {
        if (value.length > 2) {
            this.showSuggestions(value);
        } else {
            this.hideSuggestions();
        }
    }
    
    async showSuggestions(query) {
        try {
            const response = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${query}`);
            if (response.ok) {
                const data = await response.json();
                const suggestions = data.slice(0, 5).map(item => item.word);
                this.renderSuggestions(suggestions);
            }
        } catch (error) {
            console.log('Suggestions not available');
        }
    }
    
    renderSuggestions(suggestions) {
        if (suggestions.length === 0) {
            this.hideSuggestions();
            return;
        }
        
        this.searchSuggestions.innerHTML = suggestions.map(word => 
            `<div class="suggestion-item" onclick="dictionaryApp.selectSuggestion('${word}')">${word}</div>`
        ).join('');
        
        this.searchSuggestions.style.display = 'block';
    }
    
    selectSuggestion(word) {
        this.searchInput.value = word;
        this.hideSuggestions();
        this.handleSearch();
    }
    
    hideSuggestions() {
        this.searchSuggestions.style.display = 'none';
    }
    
    async handleSearch() {
        const word = this.searchInput.value.trim();
        
        if (!word) {
            this.showError('Please enter a word to search');
            return;
        }
        
        this.hideSuggestions();
        this.showLoading();
        this.hideError();
        this.hideResults();
        
        try {
            const data = await this.fetchWordDefinition(word);
            this.displayResults(data);
        } catch (error) {
            this.showError(error.message);
        } finally {
            this.hideLoading();
        }
    }
    
    async fetchWordDefinition(word) {
        try {
            const response = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${word}`);
            
            if (!response.ok) {
                if (response.status === 404) {
                    throw new Error(`"${word}" not found. Please check the spelling and try again.`);
                }
                throw new Error('Failed to fetch definition. Please try again.');
            }
            
            const data = await response.json();
            return data[0]; // Return the first result
        } catch (error) {
            throw error;
        }
    }
    
    displayResults(data) {
        this.wordTitle.textContent = data.word;
        
        // Display phonetic
        if (data.phonetic) {
            this.phonetic.textContent = data.phonetic;
            this.phonetic.style.display = 'block';
        } else {
            this.phonetic.style.display = 'none';
        }
        
        // Set up audio
        this.setupAudio(data);
        
        // Display meanings
        this.displayMeanings(data.meanings);
        
        // Display examples
        this.displayExamples(data.meanings);
        
        this.results.style.display = 'block';
        this.noResults.style.display = 'none';
    }
    
    setupAudio(data) {
        this.currentAudioUrl = null;
        
        // Look for audio in phonetics
        if (data.phonetics && data.phonetics.length > 0) {
            const audioPhonetic = data.phonetics.find(p => p.audio);
            if (audioPhonetic && audioPhonetic.audio) {
                this.currentAudioUrl = audioPhonetic.audio;
            }
        }
        
        // Enable/disable audio button
        this.playAudio.style.display = this.currentAudioUrl ? 'block' : 'none';
    }
    
    playPronunciation() {
        if (this.currentAudioUrl) {
            const audio = new Audio(this.currentAudioUrl);
            audio.play().catch(error => {
                console.log('Audio playback failed:', error);
                this.showError('Could not play pronunciation audio');
            });
        }
    }
    
    displayMeanings(meanings) {
        this.meanings.innerHTML = '';
        
        meanings.forEach(meaning => {
            const partOfSpeech = document.createElement('div');
            partOfSpeech.className = 'part-of-speech';
            partOfSpeech.textContent = meaning.partOfSpeech;
            this.meanings.appendChild(partOfSpeech);
            
            if (meaning.definitions && meaning.definitions.length > 0) {
                meaning.definitions.forEach(definition => {
                    const definitionDiv = document.createElement('div');
                    definitionDiv.className = 'definition';
                    
                    const definitionText = document.createElement('div');
                    definitionText.className = 'definition-text';
                    definitionText.textContent = definition.definition;
                    definitionDiv.appendChild(definitionText);
                    
                    if (definition.synonyms && definition.synonyms.length > 0) {
                        const synonyms = document.createElement('div');
                        synonyms.className = 'synonyms';
                        synonyms.innerHTML = `<strong>Synonyms:</strong> ${definition.synonyms.join(', ')}`;
                        definitionDiv.appendChild(synonyms);
                    }
                    
                    this.meanings.appendChild(definitionDiv);
                });
            }
        });
    }
    
    displayExamples(meanings) {
        const examples = [];
        
        meanings.forEach(meaning => {
            if (meaning.definitions) {
                meaning.definitions.forEach(definition => {
                    if (definition.example) {
                        examples.push(definition.example);
                    }
                });
            }
        });
        
        if (examples.length > 0) {
            this.examplesList.innerHTML = examples.slice(0, 3).map(example => 
                `<div class="example-item">"${example}"</div>`
            ).join('');
            this.examples.style.display = 'block';
        } else {
            this.examples.style.display = 'none';
        }
    }
    
    showLoading() {
        this.loading.style.display = 'block';
    }
    
    hideLoading() {
        this.loading.style.display = 'none';
    }
    
    showError(message) {
        this.errorMessage.textContent = message;
        this.errorMessage.style.display = 'block';
        setTimeout(() => {
            this.hideError();
        }, 5000);
    }
    
    hideError() {
        this.errorMessage.style.display = 'none';
    }
    
    showResults() {
        this.results.style.display = 'block';
        this.noResults.style.display = 'none';
    }
    
    hideResults() {
        this.results.style.display = 'none';
    }
    
    showNoResults() {
        this.noResults.style.display = 'block';
        this.results.style.display = 'none';
    }
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.dictionaryApp = new DictionaryApp();
});

// Add some common words for quick testing
const commonWords = [
    'hello', 'world', 'computer', 'javascript', 'programming', 'design', 'beautiful',
    'amazing', 'wonderful', 'fantastic', 'excellent', 'brilliant', 'awesome', 'incredible'
];

// Add keyboard shortcut for random word
document.addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.key === 'r') {
        e.preventDefault();
        const randomWord = commonWords[Math.floor(Math.random() * commonWords.length)];
        document.getElementById('searchInput').value = randomWord;
        window.dictionaryApp.handleSearch();
    }
});