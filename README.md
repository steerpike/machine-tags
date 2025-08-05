# Machine Tags Plugin for Obsidian

An Obsidian plugin that implements Flickr-style machine tags for structured metadata using the `namespace:predicate=value` convention.

## What are Machine Tags?

Machine tags are structured tags that follow a specific syntax to define extra information about content. They consist of three parts:

- **Namespace**: Defines a class or facet (e.g., 'geo', 'dc', 'event')
- **Predicate**: The property name (e.g., 'lat', 'title', 'date')
- **Value**: The actual value

## Syntax

```
namespace:predicate=value
```

### Examples

- `geo:lat=49.2827` - Geographic latitude
- `geo:lon=-123.1207` - Geographic longitude
- `dc:title="My Document"` - Dublin Core title
- `event:date=2025-08-05` - Event date
- `music:artist="The Beatles"` - Music artist
- `obsidian:project=machine-tags` - Project classification

## Features

### Core Functionality
- ✅ Parse and validate machine tag syntax
- ✅ Insert machine tags via modal dialog
- ✅ List all machine tags in current note
- ✅ Validate machine tags in documents
- ✅ Syntax highlighting in code blocks

### Visual Features
- ✅ Color-coded display of namespace, predicate, and value
- ✅ Invalid tag indication
- ✅ Organized tag listing by namespace
- ✅ Theme-compatible styling

### Settings
- ✅ Default namespace configuration
- ✅ Autocomplete toggle
- ✅ Registered namespace management
- ✅ Display options

## Commands

The plugin adds the following commands to Obsidian:

1. **Insert machine tag** - Opens a modal to create and insert a new machine tag
2. **Validate machine tags in current note** - Checks all machine tags for syntax validity
3. **List all machine tags in current note** - Shows an organized view of all machine tags

## Usage

### Inserting Machine Tags

1. Use the command palette (`Cmd/Ctrl + P`)
2. Search for "Insert machine tag"
3. Fill in the namespace, predicate, and value
4. Click "Insert" to add the tag at your cursor

### Displaying Machine Tags

Create a code block with the `machine-tags` language identifier:

````markdown
```machine-tags
geo:lat=49.2827
geo:lon=-123.1207
dc:title="Vancouver Photo"
event:type=conference
```
````

This will render with syntax highlighting and validation.

### Common Namespaces

The plugin comes with several pre-registered namespaces:

- `geo` - Geographic location data
- `dc` - Dublin Core metadata
- `exif` - Camera/photo metadata
- `music` - Music-related metadata
- `event` - Event information
- `person` - Person identification
- `obsidian` - Obsidian-specific metadata

## Installation

### From Obsidian Community Plugins (Coming Soon)
1. Open Settings → Community Plugins
2. Browse and search for "Machine Tags"
3. Install and enable the plugin

### Manual Installation
1. Download the latest release
2. Extract to `.obsidian/plugins/machine-tags/` in your vault
3. Enable the plugin in Settings → Community Plugins

### Development Installation
1. Clone this repository to `.obsidian/plugins/machine-tags/`
2. Run `npm install` to install dependencies
3. Run `npm run build` to build the plugin
4. Enable the plugin in Obsidian

## Machine Tag Specification

This plugin follows the [Flickr Machine Tags specification](https://www.flickr.com/groups/51035612836@N01/discuss/72157594497877875/):

### Namespace Rules
- Must begin with a-z
- Remaining characters may be a-z, 0-9, and underscores
- Case-insensitive

### Predicate Rules
- Must begin with a-z
- Remaining characters may be a-z, 0-9, and underscores
- Case-insensitive

### Value Rules
- May contain any characters
- Can be quoted for values with spaces
- No length restrictions

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

### Development Setup

1. Clone the repository
2. Run `npm install` to install dependencies
3. Run `npm run dev` for development with hot reload
4. Run `npm run build` for production build

### Testing

The plugin includes comprehensive testing scenarios in `TASK.md`. Please ensure all tests pass before submitting contributions.

## License

MIT License - see [LICENSE](LICENSE) file for details.

## Credits

- Based on the [Flickr Machine Tags specification](https://www.flickr.com/groups/51035612836@N01/discuss/72157594497877875/)
- Inspired by the semantic web and structured data initiatives
- Built for the [Obsidian](https://obsidian.md) knowledge management platform

## Support

If you encounter any issues or have feature requests, please [open an issue](https://github.com/steerpike/machine-tags/issues) on GitHub.
