import { github, linkedin, navigation, origin, repositories, type Project } from './site';

const author = { '@type': 'Person', '@id': `${origin}/#jellman86`, name: 'Jellman86' };

export const person = { ...author, url: `${origin}/`, sameAs: [github, linkedin] };

export const website = {
	'@type': 'WebSite',
	'@id': `${origin}/#site`,
	url: `${origin}/`,
	name: 'Jellman86',
	author: { '@id': author['@id'] }
};

/** The app a sub-site is about. Only claims the page itself makes. */
export const application = (
	project: Project,
	details: { name: string; description: string; category: string; licence: string }
) => ({
	'@type': 'SoftwareApplication',
	'@id': `${origin}/${project}/#app`,
	name: details.name,
	description: details.description,
	applicationCategory: details.category,
	operatingSystem: 'Linux, Docker',
	url: `${origin}/${project}/`,
	image: `${origin}/media/share/${project}.jpg`,
	license: details.licence,
	sameAs: repositories[project],
	author,
	offers: { '@type': 'Offer', price: '0', priceCurrency: 'GBP' }
});

export const breadcrumb = (project: Project, name: string, path: string) => {
	const here = navigation[project].find((item) => item.path === path);
	const trail = [
		{ name: 'Jellman86', path: '/' },
		{ name, path: `/${project}/` },
		...(here && path !== `/${project}/` ? [{ name: here.label, path }] : [])
	];
	return {
		'@type': 'BreadcrumbList',
		itemListElement: trail.map((step, index) => ({
			'@type': 'ListItem',
			position: index + 1,
			name: step.name,
			item: origin + step.path
		}))
	};
};
