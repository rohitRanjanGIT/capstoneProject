# AI Error Analyzer CLI 🤖

A powerful command-line tool that uses Google's Gemini AI to analyze JavaScript errors and provide intelligent solutions.

## Features

- 🔍 **Instant Error Analysis** - Get AI-powered explanations for any JavaScript error
- 🎯 **Smart Solutions** - Receive step-by-step fixes and prevention tips
- 📁 **Log File Support** - Analyze errors directly from log files
- ⚡ **Fast & Simple** - One command to analyze any error
- 🎨 **Beautiful Output** - Color-coded, easy-to-read results

## Installation

```bash
npm install -g ai-error-analyzer
```

## Quick Start

### 1. Setup API Key

Get your free Gemini API key from [Google AI Studio](https://makersuite.google.com/app/apikey)

```bash
# Set environment variable
export GEMINI_API_KEY="your_api_key_here"

# Or create .env file
echo "GEMINI_API_KEY=your_api_key_here" > .env
```

### 2. Analyze Errors

```bash
# Analyze an error message
aea analyze --error "TypeError: Cannot read property 'length' of undefined"

# Include stack trace for better analysis
aea analyze --error "ReferenceError: myVar is not defined" --stack "at main.js:15:3"

# Analyze from log file
aea analyze --file error.log

# Run demo
aea demo
```

## Usage Examples

### Basic Error Analysis

```bash
aea analyze --error "SyntaxError: Unexpected token '}'"
```

### With Stack Trace

```bash
aea analyze \
  --error "TypeError: Cannot read property 'map' of undefined" \
  --stack "at processData (/app/utils.js:42:15)"
```

### From Log File

```bash
aea analyze --file /var/log/app-errors.log
```

### Verbose Output

```bash
aea analyze --error "ReferenceError: foo is not defined" --verbose
```

## Commands

| Command   | Alias | Description                     |
| --------- | ----- | ------------------------------- |
| `analyze` | `a`   | Analyze a JavaScript error      |
| `demo`    | `d`   | Run demo with sample errors     |
| `setup`   | -     | Show API key setup instructions |
| `--help`  | `-h`  | Show help information           |

## Options

| Option                  | Description                       |
| ----------------------- | --------------------------------- |
| `-e, --error <message>` | Error message to analyze          |
| `-f, --file <path>`     | Analyze error from log file       |
| `-s, --stack <trace>`   | Include stack trace               |
| `-v, --verbose`         | Show detailed output              |
| `--format <type>`       | Output format (structured/simple) |

## Sample Output

```
🔍 AI Error Analysis

════════════════════════════════════════════════════════════
📋 Error: TypeError: Cannot read property 'length' of undefined
════════════════════════════════════════════════════════════

Problem: You're trying to access the 'length' property on a variable that is undefined

Root Cause: The variable you're calling .length on hasn't been initialized or returned undefined from a function

Solution:
  • Check if the variable exists before accessing properties
  • Use optional chaining: variable?.length
  • Add proper error handling and validation

Code Example:
  // ❌ Problematic
  const result = someFunction();
  console.log(result.length);

  // ✅ Fixed
  const result = someFunction();
  if (result && result.length) {
    console.log(result.length);
  }

Prevention: Always validate data before accessing properties, especially from API calls or user input

════════════════════════════════════════════════════════════
✅ Analysis complete!
```

## Requirements

- Node.js 16.0.0 or higher
- Google Gemini API key (free tier available)

## Troubleshooting

### API Key Issues

```bash
# Check if key is set
echo $GEMINI_API_KEY

# Setup help
aea setup
```

### Permission Issues

```bash
# Make CLI executable
chmod +x /usr/local/bin/aea
```

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

MIT License - see [LICENSE](LICENSE) file for details.

## Support

- 🐛 [Report Issues](https://github.com/yourusername/ai-error-analyzer/issues)
- 💡 [Feature Requests](https://github.com/yourusername/ai-error-analyzer/issues)
- 📧 [Email Support](mailto:your.email@example.com)

---

Made with ❤️ by developers, for developers.
