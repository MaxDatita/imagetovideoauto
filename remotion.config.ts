import { Config } from '@remotion/cli/config';

Config.setVideoImageFormat('jpeg');
Config.setOverwriteOutput(true);
Config.setCodec('h264');
Config.setPixelFormat('yuv420p');

export default {
  width: 1080,
  height: 1920,
  fps: 30,
  codec: 'h264',
  videoBitrate: '6M',
};
