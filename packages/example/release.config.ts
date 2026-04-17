import releaseConfig from '@repo/shared-config/release';

export default {
	...releaseConfig,
	tagFormat: 'example-v${version}',
};