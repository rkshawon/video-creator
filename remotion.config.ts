import { Config } from '@remotion/cli/config';

const mediaDir = process.env.REMOTION_MEDIA_DIR || 'E:\\remotion-media\\input';

Config.setVideoImageFormat('jpeg');
Config.setOverwriteOutput(true);
Config.setPublicDir(mediaDir);
