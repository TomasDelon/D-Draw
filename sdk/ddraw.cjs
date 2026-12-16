#!/usr/bin/env node
'use strict'
const args=process.argv.slice(2)
if(!args.length||args.length===1&&['--help','-h'].includes(args[0])){
 console.log(`D Draw ${require('./package.json').version}

  ddraw draw "torus(2,.7)" donut.svg interactive
  ddraw draw figure.dd figure.svg [static|interactive|animated]
  ddraw source figure.svg
  ddraw studies altitude
  ddraw help [topic]
  ddraw --version

Open the SVG directly in a browser. Use a fresh output name for each export.
More commands: math-diagrams --help`)
}else if(['help','--help','-h'].includes(args[0])){
 try{
  console.log(require('./topic-help.cjs').topicHelp(args.slice(1))
   .replaceAll('node generate-cli.cjs','ddraw')
   .replace('From the SDK directory, use fresh output filenames.','Use fresh output filenames.')
   .replace('Syntax guide skills/', 'Syntax guide https://github.com/TomasDelon/D-Draw/blob/v'+require('./package.json').version+'/sdk/skills/'))
 }catch(error){console.error(error.message);process.exitCode=1}
}else require('./generate-cli.cjs')
