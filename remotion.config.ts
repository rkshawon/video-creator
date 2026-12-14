import { Config } from '@remotion/cli/config';

const mediaDir = process.env.REMOTION_MEDIA_DIR || 'E:\\remotion-media\\input';

Config.setVideoImageFormat('jpeg');
// Draw frames on the GPU (ANGLE -> Direct3D 11) in Studio and CLI renders.
Config.setChromiumOpenGlRenderer('angle');
Config.setOverwriteOutput(true);
Config.setPublicDir(mediaDir);
