#!/bin/sh
# Copies the prebuilt Playroom files this site links to. Nothing is compiled or edited.
cd "$(dirname "$0")"; P=node_modules/playroom-theme; O=site/playroom
rm -rf $O; mkdir -p $O/dist
for f in playroom.css elements.css collection.css studio.css path.css scene.css reactions.css elements.js collection.js progress.js playroom.js Tailwind-LICENSE.txt; do cp $P/dist/$f $O/dist/; done
cp -r $P/fonts $O/fonts; cp $P/LICENSE $O/
