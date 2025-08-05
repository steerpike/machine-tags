import { App, Editor, MarkdownView, Modal, Notice, Plugin, PluginSettingTab, Setting, TFile } from 'obsidian';

interface MachineTagsSettings {
	defaultNamespace: string;
	enableAutoComplete: boolean;
	showInlineDisplay: boolean;
	registeredNamespaces: Record<string, string>;
	enableVaultIndex: boolean;
	indexBatchSize: number;
}

interface MachineTagIndex {
	tags: Map<string, Set<string>>; // "namespace:predicate=value" -> Set of file paths
	byNamespace: Map<string, Map<string, Map<string, Set<string>>>>; // namespace -> predicate -> value -> file paths
	byFile: Map<string, MachineTag[]>; // file path -> tags in that file
	lastUpdated: Map<string, number>; // file path -> timestamp
}

interface SearchQueryPattern {
	namespace: string;
	predicate: string;
	value: string;
	type: 'full' | 'namespace-only';
}

const DEFAULT_SETTINGS: MachineTagsSettings = {
	defaultNamespace: 'obsidian',
	enableAutoComplete: true,
	showInlineDisplay: true,
	enableVaultIndex: true,
	indexBatchSize: 50,
	registeredNamespaces: {
		'geo': 'Geographic location data',
		'dc': 'Dublin Core metadata',
		'exif': 'Camera/photo metadata',
		'music': 'Music-related metadata',
		'event': 'Event information',
		'person': 'Person identification',
		'obsidian': 'Obsidian-specific metadata'
	}
}

interface MachineTag {
	namespace: string;
	predicate: string;
	value: string;
	raw: string;
	isValid: boolean;
}

export default class MachineTagsPlugin extends Plugin {
	settings: MachineTagsSettings;
	tagIndex: MachineTagIndex = {
		tags: new Map(),
		byNamespace: new Map(),
		byFile: new Map(),
		lastUpdated: new Map()
	};

	async onload() {
		await this.loadSettings();

		// Register commands
		this.addCommand({
			id: 'insert-machine-tag',
			name: 'Insert machine tag',
			editorCallback: (editor: Editor, view: MarkdownView) => {
				new MachineTagModal(this.app, this, editor).open();
			}
		});

		this.addCommand({
			id: 'validate-machine-tags',
			name: 'Validate machine tags in current note',
			editorCallback: (editor: Editor, view: MarkdownView) => {
				this.validateMachineTagsInNote(editor);
			}
		});

		this.addCommand({
			id: 'list-machine-tags',
			name: 'List all machine tags in current note',
			editorCallback: (editor: Editor, view: MarkdownView) => {
				this.listMachineTagsInNote(editor);
			}
		});

		this.addCommand({
			id: 'search-machine-tags',
			name: 'Search vault by machine tags',
			callback: () => {
				new MachineTagSearchModal(this.app, this).open();
			}
		});

		this.addCommand({
			id: 'index-vault-machine-tags',
			name: 'Rebuild machine tag index',
			callback: async () => {
				await this.rebuildTagIndex();
			}
		});

		// Add settings tab
		this.addSettingTab(new MachineTagsSettingTab(this.app, this));

		// Register code block processor for machine tag rendering
		this.registerMarkdownCodeBlockProcessor('machine-tags', (source, el, ctx) => {
			this.renderMachineTagBlock(source, el);
		});

		console.log('Machine Tags plugin loaded');
	}

	onunload() {
		console.log('Machine Tags plugin unloaded');
	}

	async loadSettings() {
		this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
	}

	async saveSettings() {
		await this.saveData(this.settings);
	}

	/**
	 * Parse a machine tag string according to Flickr specification
	 */
	parseMachineTag(tagString: string): MachineTag {
		const machineTagRegex = /^([a-z][a-z0-9_]*):([a-z][a-z0-9_]*)=(.+)$/i;
		const match = tagString.match(machineTagRegex);

		if (!match) {
			return {
				namespace: '',
				predicate: '',
				value: '',
				raw: tagString,
				isValid: false
			};
		}

		return {
			namespace: match[1].toLowerCase(),
			predicate: match[2].toLowerCase(),
			value: match[3],
			raw: tagString,
			isValid: true
		};
	}

	/**
	 * Find all machine tags in a given text
	 */
	findMachineTagsInText(text: string): MachineTag[] {
		// Updated regex to handle quoted values with spaces
		const machineTagRegex = /\b([a-z][a-z0-9_]*):([a-z][a-z0-9_]*)=("(?:[^"\\]|\\.)*"|[^\s,]+)/gi;
		const matches = text.matchAll(machineTagRegex);
		const tags: MachineTag[] = [];

		for (const match of matches) {
			const tag = this.parseMachineTag(match[0]);
			if (tag.isValid) {
				tags.push(tag);
			}
		}

		return tags;
	}

	/**
	 * Validate machine tags in the current note
	 */
	validateMachineTagsInNote(editor: Editor) {
		const content = editor.getValue();
		const machineTags = this.findMachineTagsInText(content);

		if (machineTags.length === 0) {
			new Notice('No machine tags found in current note');
			return;
		}

		const invalid = machineTags.filter(tag => !tag.isValid);
		if (invalid.length === 0) {
			new Notice(`All ${machineTags.length} machine tags are valid`);
		} else {
			new Notice(`Found ${invalid.length} invalid machine tags`);
		}
	}

	/**
	 * List all machine tags in the current note
	 */
	listMachineTagsInNote(editor: Editor) {
		const content = editor.getValue();
		const machineTags = this.findMachineTagsInText(content);

		if (machineTags.length === 0) {
			new Notice('No machine tags found in current note');
			return;
		}

		new MachineTagListModal(this.app, machineTags).open();
	}

	/**
	 * Render machine tag code block
	 */
	renderMachineTagBlock(source: string, el: HTMLElement) {
		const lines = source.trim().split('\n');
		const container = el.createDiv({ cls: 'machine-tags-block' });

		for (const line of lines) {
			if (line.trim()) {
				const tag = this.parseMachineTag(line.trim());
				const tagEl = container.createDiv({ cls: 'machine-tag' });

				if (tag.isValid) {
					tagEl.addClass('valid');
					tagEl.innerHTML = `
						<span class="namespace">${tag.namespace}</span>:
						<span class="predicate">${tag.predicate}</span>=
						<span class="value">${tag.value}</span>
					`;
				} else {
					tagEl.addClass('invalid');
					tagEl.textContent = line.trim();
				}
			}
		}
	}

	/**
	 * Rebuild the entire vault machine tag index
	 */
	async rebuildTagIndex(): Promise<void> {
		if (!this.settings.enableVaultIndex) {
			new Notice('Vault indexing is disabled in settings');
			return;
		}

		new Notice('Rebuilding machine tag index...');

		// Clear existing index
		this.tagIndex.tags.clear();
		this.tagIndex.byNamespace.clear();
		this.tagIndex.byFile.clear();
		this.tagIndex.lastUpdated.clear();

		const files = this.app.vault.getMarkdownFiles();
		const batchSize = this.settings.indexBatchSize;
		let processedCount = 0;

		for (let i = 0; i < files.length; i += batchSize) {
			const batch = files.slice(i, i + batchSize);

			for (const file of batch) {
				try {
					await this.indexFile(file);
					processedCount++;
				} catch (error) {
					console.error(`Error indexing file ${file.path}:`, error);
				}
			}

			// Yield to UI periodically
			if (i % (batchSize * 5) === 0) {
				await new Promise(resolve => setTimeout(resolve, 10));
				new Notice(`Indexed ${processedCount}/${files.length} files...`);
			}
		}

		new Notice(`Machine tag index rebuilt: ${processedCount} files indexed`);
	}

	/**
	 * Index a single file for machine tags
	 */
	async indexFile(file: TFile): Promise<void> {
		const content = await this.app.vault.read(file);
		const tags = this.findMachineTagsInText(content);
		const filePath = file.path;

		// Remove old entries for this file
		this.removeFileFromIndex(filePath);

		// Add new entries
		this.tagIndex.byFile.set(filePath, tags);
		this.tagIndex.lastUpdated.set(filePath, Date.now());

		for (const tag of tags) {
			if (!tag.isValid) continue;

			const fullTag = `${tag.namespace}:${tag.predicate}=${tag.value}`;

			// Add to main tags index
			if (!this.tagIndex.tags.has(fullTag)) {
				this.tagIndex.tags.set(fullTag, new Set());
			}
			this.tagIndex.tags.get(fullTag)!.add(filePath);

			// Add to namespace index
			if (!this.tagIndex.byNamespace.has(tag.namespace)) {
				this.tagIndex.byNamespace.set(tag.namespace, new Map());
			}

			const namespaceMap = this.tagIndex.byNamespace.get(tag.namespace)!;
			if (!namespaceMap.has(tag.predicate)) {
				namespaceMap.set(tag.predicate, new Map());
			}

			const predicateMap = namespaceMap.get(tag.predicate)!;
			if (!predicateMap.has(tag.value)) {
				predicateMap.set(tag.value, new Set());
			}

			predicateMap.get(tag.value)!.add(filePath);
		}
	}

	/**
	 * Remove a file from the index
	 */
	private removeFileFromIndex(filePath: string): void {
		const existingTags = this.tagIndex.byFile.get(filePath) || [];

		for (const tag of existingTags) {
			if (!tag.isValid) continue;

			const fullTag = `${tag.namespace}:${tag.predicate}=${tag.value}`;

			// Remove from main tags index
			const tagFiles = this.tagIndex.tags.get(fullTag);
			if (tagFiles) {
				tagFiles.delete(filePath);
				if (tagFiles.size === 0) {
					this.tagIndex.tags.delete(fullTag);
				}
			}

			// Remove from namespace index
			const namespaceMap = this.tagIndex.byNamespace.get(tag.namespace);
			if (namespaceMap) {
				const predicateMap = namespaceMap.get(tag.predicate);
				if (predicateMap) {
					const valueSet = predicateMap.get(tag.value);
					if (valueSet) {
						valueSet.delete(filePath);
						if (valueSet.size === 0) {
							predicateMap.delete(tag.value);
							if (predicateMap.size === 0) {
								namespaceMap.delete(tag.predicate);
								if (namespaceMap.size === 0) {
									this.tagIndex.byNamespace.delete(tag.namespace);
								}
							}
						}
					}
				}
			}
		}

		this.tagIndex.byFile.delete(filePath);
		this.tagIndex.lastUpdated.delete(filePath);
	}

	/**
	 * Search for files matching a machine tag query pattern
	 */
	searchMachineTags(query: string): Set<string> {
		if (!this.settings.enableVaultIndex) {
			new Notice('Vault indexing is disabled. Enable it in settings to use search.');
			return new Set();
		}

		const trimmedQuery = query.trim();
		if (!trimmedQuery) return new Set();

		// Parse the query pattern
		const queryPattern = this.parseSearchQuery(trimmedQuery);
		if (!queryPattern) {
			return new Set();
		}

		return this.executeSearchQuery(queryPattern);
	}

	/**
	 * Parse a search query into a searchable pattern
	 */
	private parseSearchQuery(query: string): SearchQueryPattern | null {
		// Handle different query formats:
		// namespace:predicate=value (exact)
		// namespace:predicate=* (any value)
		// namespace:*=value (any predicate)
		// *:predicate=value (any namespace)
		// namespace: (all in namespace)

		const patterns = [
			// Full pattern: namespace:predicate=value
			/^([a-z*][a-z0-9_*]*):([a-z*][a-z0-9_*]*)=(.+)$/i,
			// Namespace only: namespace:
			/^([a-z][a-z0-9_]*):$/i
		];

		for (const pattern of patterns) {
			const match = query.match(pattern);
			if (match) {
				if (match.length === 2) {
					// namespace: format
					return {
						namespace: match[1].toLowerCase(),
						predicate: '*',
						value: '*',
						type: 'namespace-only'
					};
				} else {
					// Full format
					return {
						namespace: match[1].toLowerCase(),
						predicate: match[2].toLowerCase(),
						value: match[3],
						type: 'full'
					};
				}
			}
		}

		return null;
	}

	/**
	 * Execute a parsed search query
	 */
	private executeSearchQuery(pattern: SearchQueryPattern): Set<string> {
		const results = new Set<string>();

		if (pattern.type === 'namespace-only') {
			// Return all files with tags in this namespace
			const namespaceMap = this.tagIndex.byNamespace.get(pattern.namespace);
			if (namespaceMap) {
				for (const predicateMap of namespaceMap.values()) {
					for (const valueSet of predicateMap.values()) {
						valueSet.forEach(file => results.add(file));
					}
				}
			}
			return results;
		}

		// Handle full pattern with wildcards
		if (pattern.namespace === '*') {
			// Search across all namespaces
			for (const [namespace, namespaceMap] of this.tagIndex.byNamespace) {
				this.searchInNamespace(namespace, pattern.predicate, pattern.value, results);
			}
		} else {
			// Search in specific namespace
			this.searchInNamespace(pattern.namespace, pattern.predicate, pattern.value, results);
		}

		return results;
	}

	/**
	 * Search within a specific namespace
	 */
	private searchInNamespace(namespace: string, predicate: string, value: string, results: Set<string>): void {
		const namespaceMap = this.tagIndex.byNamespace.get(namespace);
		if (!namespaceMap) return;

		if (predicate === '*') {
			// Any predicate
			for (const predicateMap of namespaceMap.values()) {
				this.searchInPredicate(predicateMap, value, results);
			}
		} else {
			// Specific predicate
			const predicateMap = namespaceMap.get(predicate);
			if (predicateMap) {
				this.searchInPredicate(predicateMap, value, results);
			}
		}
	}

	/**
	 * Search within a specific predicate map
	 */
	private searchInPredicate(predicateMap: Map<string, Set<string>>, value: string, results: Set<string>): void {
		if (value === '*') {
			// Any value
			for (const valueSet of predicateMap.values()) {
				valueSet.forEach(file => results.add(file));
			}
		} else {
			// Specific value - try multiple formats
			const searchVariants = [
				value, // Exact as provided
				value.replace(/^"(.*)"$/, '$1'), // Remove surrounding quotes
				`"${value}"`, // Add quotes if not present
				value.toLowerCase(), // Try lowercase
				value.replace(/^"(.*)"$/, '$1').toLowerCase() // Remove quotes and lowercase
			];

			for (const variant of searchVariants) {
				const valueSet = predicateMap.get(variant);
				if (valueSet) {
					valueSet.forEach(file => results.add(file));
				}
			}
		}
	}
}

class MachineTagModal extends Modal {
	plugin: MachineTagsPlugin;
	editor: Editor;

	constructor(app: App, plugin: MachineTagsPlugin, editor: Editor) {
		super(app);
		this.plugin = plugin;
		this.editor = editor;
	}

	onOpen() {
		const { contentEl } = this;
		contentEl.createEl('h2', { text: 'Insert Machine Tag' });

		const form = contentEl.createDiv();

		let namespace = '';
		let predicate = '';
		let value = '';

		new Setting(form)
			.setName('Namespace')
			.setDesc('The namespace for the machine tag (e.g., geo, dc, event)')
			.addText(text => text
				.setPlaceholder('namespace')
				.onChange(val => namespace = val));

		new Setting(form)
			.setName('Predicate')
			.setDesc('The predicate/property name (e.g., lat, title, date)')
			.addText(text => text
				.setPlaceholder('predicate')
				.onChange(val => predicate = val));

		new Setting(form)
			.setName('Value')
			.setDesc('The value for this property')
			.addText(text => text
				.setPlaceholder('value')
				.onChange(val => value = val));

		new Setting(form)
			.addButton(btn => btn
				.setButtonText('Insert')
				.setCta()
				.onClick(() => {
					if (namespace && predicate && value) {
						const machineTag = `${namespace}:${predicate}=${value}`;
						this.editor.replaceRange(machineTag, this.editor.getCursor());
						this.close();
					} else {
						new Notice('Please fill in all fields');
					}
				}));
	}

	onClose() {
		const { contentEl } = this;
		contentEl.empty();
	}
}

class MachineTagListModal extends Modal {
	machineTags: MachineTag[];

	constructor(app: App, machineTags: MachineTag[]) {
		super(app);
		this.machineTags = machineTags;
	}

	onOpen() {
		const { contentEl } = this;
		contentEl.createEl('h2', { text: 'Machine Tags in Current Note' });

		const container = contentEl.createDiv({ cls: 'machine-tags-list' });

		// Group by namespace
		const groupedTags = this.machineTags.reduce((acc, tag) => {
			if (!acc[tag.namespace]) {
				acc[tag.namespace] = [];
			}
			acc[tag.namespace].push(tag);
			return acc;
		}, {} as Record<string, MachineTag[]>);

		for (const [namespace, tags] of Object.entries(groupedTags)) {
			const namespaceEl = container.createDiv({ cls: 'namespace-group' });
			namespaceEl.createEl('h3', { text: namespace, cls: 'namespace-header' });

			const tagsList = namespaceEl.createDiv({ cls: 'tags-list' });
			for (const tag of tags) {
				const tagEl = tagsList.createDiv({ cls: 'machine-tag-item' });
				tagEl.innerHTML = `
					<code class="machine-tag-full">${tag.raw}</code>
					<div class="machine-tag-parts">
						<span class="predicate">${tag.predicate}</span> =
						<span class="value">${tag.value}</span>
					</div>
				`;
			}
		}
	}

	onClose() {
		const { contentEl } = this;
		contentEl.empty();
	}
}

class MachineTagSearchModal extends Modal {
	plugin: MachineTagsPlugin;

	constructor(app: App, plugin: MachineTagsPlugin) {
		super(app);
		this.plugin = plugin;
	}

	onOpen() {
		const { contentEl } = this;
		contentEl.createEl('h2', { text: 'Search Machine Tags' });

		const form = contentEl.createDiv();

		// Add instructions
		const instructions = form.createDiv({ cls: 'machine-tag-search-instructions' });
		instructions.innerHTML = `
			<p><strong>Search patterns:</strong></p>
			<ul>
				<li><code>namespace:predicate=value</code> - Exact match</li>
				<li><code>namespace:predicate=*</code> - Any value for predicate</li>
				<li><code>namespace:*=value</code> - Any predicate with value</li>
				<li><code>*:predicate=value</code> - Any namespace with predicate/value</li>
				<li><code>namespace:</code> - All tags in namespace</li>
			</ul>
		`;

		let query = '';

		new Setting(form)
			.setName('Search query')
			.setDesc('Enter a machine tag search pattern')
			.addText(text => text
				.setPlaceholder('geo:lat=*')
				.onChange(val => query = val));

		const resultsContainer = form.createDiv({ cls: 'search-results' });

		new Setting(form)
			.addButton(btn => btn
				.setButtonText('Search')
				.setCta()
				.onClick(() => {
					if (query.trim()) {
						this.performSearch(query.trim(), resultsContainer);
					} else {
						new Notice('Please enter a search query');
					}
				}));
	}

	performSearch(query: string, resultsContainer: HTMLElement) {
		resultsContainer.empty();

		const results = this.plugin.searchMachineTags(query);

		if (results.size === 0) {
			resultsContainer.createEl('p', { text: 'No matching files found.', cls: 'no-results' });
			return;
		}

		resultsContainer.createEl('h3', { text: `Found ${results.size} files:` });

		const resultsList = resultsContainer.createDiv({ cls: 'search-results-list' });

		for (const filePath of results) {
			const resultItem = resultsList.createDiv({ cls: 'search-result-item' });

			const link = resultItem.createEl('a', {
				text: filePath,
				cls: 'internal-link'
			});

			link.addEventListener('click', (e) => {
				e.preventDefault();
				this.app.workspace.openLinkText(filePath, '');
				this.close();
			});

			// Show the matching tags from this file
			const fileTags = this.plugin.tagIndex.byFile.get(filePath) || [];
			if (fileTags.length > 0) {
				const tagsDisplay = resultItem.createDiv({ cls: 'file-tags' });
				tagsDisplay.innerHTML = fileTags
					.filter(tag => tag.isValid)
					.map(tag => `<code>${tag.raw}</code>`)
					.join(' ');
			}
		}
	}

	onClose() {
		const { contentEl } = this;
		contentEl.empty();
	}
}

class MachineTagsSettingTab extends PluginSettingTab {
	plugin: MachineTagsPlugin;

	constructor(app: App, plugin: MachineTagsPlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	display(): void {
		const { containerEl } = this;
		containerEl.empty();

		containerEl.createEl('h2', { text: 'Machine Tags Settings' });

		new Setting(containerEl)
			.setName('Default namespace')
			.setDesc('The default namespace to use when creating new machine tags')
			.addText(text => text
				.setPlaceholder('obsidian')
				.setValue(this.plugin.settings.defaultNamespace)
				.onChange(async (value) => {
					this.plugin.settings.defaultNamespace = value;
					await this.plugin.saveSettings();
				}));

		new Setting(containerEl)
			.setName('Enable autocomplete')
			.setDesc('Enable autocomplete suggestions for namespaces and predicates')
			.addToggle(toggle => toggle
				.setValue(this.plugin.settings.enableAutoComplete)
				.onChange(async (value) => {
					this.plugin.settings.enableAutoComplete = value;
					await this.plugin.saveSettings();
				}));

		new Setting(containerEl)
			.setName('Show inline display')
			.setDesc('Show machine tags with syntax highlighting in editor')
			.addToggle(toggle => toggle
				.setValue(this.plugin.settings.showInlineDisplay)
				.onChange(async (value) => {
					this.plugin.settings.showInlineDisplay = value;
					await this.plugin.saveSettings();
				}));

		new Setting(containerEl)
			.setName('Enable vault indexing')
			.setDesc('Index machine tags across the entire vault for search functionality')
			.addToggle(toggle => toggle
				.setValue(this.plugin.settings.enableVaultIndex)
				.onChange(async (value) => {
					this.plugin.settings.enableVaultIndex = value;
					await this.plugin.saveSettings();
					if (value) {
						new Notice('Vault indexing enabled. Use "Rebuild machine tag index" command to start indexing.');
					}
				}));

		new Setting(containerEl)
			.setName('Index batch size')
			.setDesc('Number of files to process at once during indexing (lower = less memory usage)')
			.addText(text => text
				.setPlaceholder('50')
				.setValue(String(this.plugin.settings.indexBatchSize))
				.onChange(async (value) => {
					const num = parseInt(value);
					if (!isNaN(num) && num > 0) {
						this.plugin.settings.indexBatchSize = num;
						await this.plugin.saveSettings();
					}
				}));

		containerEl.createEl('h3', { text: 'Registered Namespaces' });
		containerEl.createEl('p', {
			text: 'Manage known namespaces and their descriptions for better autocomplete and validation.',
			cls: 'setting-item-description'
		});

		for (const [namespace, description] of Object.entries(this.plugin.settings.registeredNamespaces)) {
			new Setting(containerEl)
				.setName(namespace)
				.setDesc(description)
				.addButton(btn => btn
					.setButtonText('Remove')
					.onClick(async () => {
						delete this.plugin.settings.registeredNamespaces[namespace];
						await this.plugin.saveSettings();
						this.display();
					}));
		}

		new Setting(containerEl)
			.setName('Add new namespace')
			.setDesc('Register a new namespace for autocomplete and validation')
			.addText(text => text.setPlaceholder('namespace'))
			.addText(text => text.setPlaceholder('description'))
			.addButton(btn => btn
				.setButtonText('Add')
				.onClick(async () => {
					const inputs = containerEl.querySelectorAll('input');
					const namespace = (inputs[inputs.length - 2] as HTMLInputElement).value;
					const description = (inputs[inputs.length - 1] as HTMLInputElement).value;

					if (namespace && description) {
						this.plugin.settings.registeredNamespaces[namespace] = description;
						await this.plugin.saveSettings();
						this.display();
					}
				}));
	}
}
