import { translateMessage } from '../../i18n';
import { useTranslation } from 'next-i18next';
import React, { useEffect, useRef, useState } from 'react';
import { Alert, Box, Button, FormControl, MenuItem, Stack, Typography, Select, TextField } from '@mui/material';
import { BoardArticleCategory } from '../../enums/board-article.enum';
import { Editor } from '@toast-ui/react-editor';
import { useRouter } from 'next/router';
import '@toast-ui/editor/dist/toastui-editor.css';
import '@toast-ui/editor/dist/i18n/ko-kr';
import '@toast-ui/editor/dist/i18n/ru-ru';
import { useMutation, useQuery, useReactiveVar } from '@apollo/client';
import { CREATE_BOARD_ARTICLE, UPDATE_BOARD_ARTICLE } from '../../../apollo/user/mutation';
import { GET_BOARD_ARTICLE } from '../../../apollo/user/query';
import { userVar } from '../../../apollo/store';
import { imageUrl, uploadImages } from '../../uploads';
import { sweetErrorHandling, sweetTopSuccessAlert } from '../../sweetAlert';

const TuiEditor = () => {
	const { t } = useTranslation('common');
	const editorRef = useRef<Editor>(null);
	const router = useRouter();
	const user = useReactiveVar(userVar);
	const articleId = typeof router.query.articleId === 'string' ? router.query.articleId : '';
	const [articleCategory, setArticleCategory] = useState<BoardArticleCategory>(BoardArticleCategory.FREE);
	const [values, setValues] = useState({ articleTitle: '', articleContent: '', articleImage: '' });
	const [uploading, setUploading] = useState(false);
	const [uploadError, setUploadError] = useState('');
	const [createBoardArticle, { loading: creating }] = useMutation(CREATE_BOARD_ARTICLE);
	const [updateBoardArticle, { loading: updating }] = useMutation(UPDATE_BOARD_ARTICLE);
	const { data, loading, error } = useQuery(GET_BOARD_ARTICLE, {
		variables: { input: articleId },
		skip: !articleId,
		fetchPolicy: 'network-only',
	});
	const article = data?.getBoardArticle;
	const busy = creating || updating || uploading;
	useEffect(() => {
		if (!article) return;
		setValues({
			articleTitle: article.articleTitle,
			articleContent: article.articleContent,
			articleImage: article.articleImage ?? '',
		});
		setArticleCategory(article.articleCategory);
		editorRef.current?.getInstance().setHTML(article.articleContent);
	}, [article]);
	const handleSave = async () => {
		if (busy) return;
		try {
			const editor = editorRef.current?.getInstance();
			const input = { ...values, articleTitle: values.articleTitle.trim(), articleContent: editor?.getHTML() ?? '' };
			if (input.articleTitle.length < 3 || input.articleTitle.length > 50)
				throw new Error('Use 3–50 characters for the title.');
			if (!editor?.getMarkdown().trim() || input.articleContent.length < 3 || input.articleContent.length > 250)
				throw new Error('Article content must contain 3–250 characters, including formatting.');
			if (articleId) await updateBoardArticle({ variables: { input: { ...input, _id: articleId } } });
			else await createBoardArticle({ variables: { input: { ...input, articleCategory } } });
			await sweetTopSuccessAlert(articleId ? 'Article updated successfully' : 'Article created successfully', 700);
			await router.push('/mypage?category=myArticles');
		} catch (err: any) {
			await sweetErrorHandling(err);
		}
	};
	if (articleId && loading) return <Typography role="status">{t('Loading your article...')}</Typography>;
	if (error) return <Alert severity="error">{translateMessage(error.message)}</Alert>;
	if (!user._id || user.memberStatus !== 'ACTIVE')
		return <Alert severity="info">{t('An active account is required to write articles.')}</Alert>;
	if (articleId && (!article || article.memberId !== user._id))
		return <Alert severity="warning">{t('Only the author can edit this article.')}</Alert>;
	return (
		<Stack className="article-editor" spacing={2}>
			{translateMessage(uploadError) && <Alert severity="error">{translateMessage(uploadError)}</Alert>}
			<Stack className="article-fields">
				<Box component="div" className="form_row">
					<Typography sx={{ my: 1 }}>{t('Category')}</Typography>
					<FormControl fullWidth>
						<Select
							value={articleCategory}
							onChange={(e) => setArticleCategory(e.target.value as BoardArticleCategory)}
							disabled={!!articleId || busy}
							inputProps={{ 'aria-label': t('Article category') }}
						>
							{Object.values(BoardArticleCategory).map((category) => (
								<MenuItem value={category} key={category}>
									{t('enum.BoardArticleCategory.' + category)}
								</MenuItem>
							))}
						</Select>
					</FormControl>
					{articleId && <Typography variant="caption">{t('Category is set when an article is created.')}</Typography>}
				</Box>
				<TextField
					fullWidth
					label={t('Title')}
					value={values.articleTitle}
					inputProps={{ minLength: 3, maxLength: 50 }}
					onChange={(e) => setValues({ ...values, articleTitle: e.target.value })}
					disabled={busy}
				/>
			</Stack>
			<Editor
				key={router.locale}
				language={router.locale === 'kr' ? 'ko-KR' : router.locale === 'ru' ? 'ru-RU' : 'en-US'}
				ref={editorRef}
				initialValue={values.articleContent}
				placeholder={t('Share your gaming ideas...')}
				previewStyle="vertical"
				height="480px"
				initialEditType="wysiwyg"
				toolbarItems={[
					['heading', 'bold', 'italic', 'strike'],
					['image', 'table', 'link'],
					['ul', 'ol', 'task'],
				]}
				onChange={() =>
					setValues((prev) => ({ ...prev, articleContent: editorRef.current?.getInstance().getHTML() ?? '' }))
				}
				hooks={{
					addImageBlobHook: async (image: Blob, callback: (url: string, text: string) => void) => {
						setUploading(true);
						setUploadError('');
						try {
							const file = new File([image], image.type === 'image/png' ? 'article-image.png' : 'article-image.jpg', {
								type: image.type,
							});
							const [path] = await uploadImages([file], 'article');
							setValues((prev) => ({ ...prev, articleImage: path }));
							callback(imageUrl(path), t('Article image'));
						} catch (err: any) {
							setUploadError(err.message);
						} finally {
							setUploading(false);
						}
						return false;
					},
				}}
			/>
			<Typography variant="caption" color={values.articleContent.length > 250 ? 'error' : 'text.secondary'}>
				{values.articleContent.length}
				{t('/250 characters, including formatting')}{' '}
			</Typography>
			<Stack direction="row" justifyContent="center" gap={2}>
				<Button variant="outlined" disabled={busy} onClick={() => void router.push('/mypage?category=myArticles')}>
					{t('Cancel')}{' '}
				</Button>
				<Button
					variant="contained"
					disabled={busy || values.articleTitle.trim().length < 3 || values.articleContent.length > 250}
					onClick={() => void handleSave()}
				>
					{busy ? t('Saving...') : articleId ? t('Save changes') : t('Publish article')}
				</Button>
			</Stack>
		</Stack>
	);
};
export default TuiEditor;
