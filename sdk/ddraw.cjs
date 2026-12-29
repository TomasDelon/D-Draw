#!/usr/bin/env node
'use strict'
const args=process.argv.slice(2)
if(!args.length||args.length===1&&['--help','-h'].includes(args[0])){
 console.log(`D Draw ${require('./package.json').version}

  ddraw draw "torus(2,.7)" donut.svg interactive
  ddraw draw figure.dd figure.svg [static|interactive|animated]
  ddraw draw - figure.svg interactive  (read source from stdin)
  ddraw find <topic>
  ddraw start lab-binary-parity even.dd
  ddraw run even.dd --word 101
  ddraw compare left.dd right.dd
  ddraw run program.dd [--time seconds] [name=value ...]
  ddraw table program.dd [--samples 25] [--sweep name] [--csv]
  ddraw format program.dd
  ddraw bundle main.dd standalone.dd library.dd
  ddraw sheet lesson.html first.dd second.dd [--static third.dd]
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
   .replace('Syntax guide skills/',()=> 'Syntax guide '+require('node:path').join(__dirname,'skills')+'/'))
 }catch(error){console.error(error.message);process.exitCode=1}
}else require('./generate-cli.cjs')
