import * as path from 'path';

export const JSON_FILE_PATHS = {
  landingPage: {
    default: path.join(
      __dirname,
      '../../web/landing-page/json/image-evento-landingPage.json'
    ),
    fallback: path.join(
      process.cwd(),
      'src/web/landing-page/json/image-evento-landingPage.json'
    ),
  },
};
