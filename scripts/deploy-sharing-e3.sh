#!/usr/bin/env bash
# The sharing engine's deploy for this app is the kit's (bin/app-deploy-e3.sh, kit v0.3.255): a fix to it comes with the pin.
cd "$(dirname "$0")/.." && exec node_modules/@tinymachines/kit/bin/app-deploy-e3.sh "$@"
