# Athena emotion classifier

For personal, noncommercial use. Response sentences are original templates. The classifier predicts a broad emotion from English text, including a speech transcript. It does not infer mental health, facial expression or vocal affect.

## Data and credit

* Hannah Rashkin, Eric Michael Smith, Margaret Li and Y-Lan Boureau (2019). [EmpatheticDialogues](https://github.com/facebookresearch/EmpatheticDialogues), [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). Use first speaker turns and, in training only, scenario prompts for the listed categories. Conversation-level labels are approximate labels for the first turn.
* Dorottya Demszky et al. (2020). [GoEmotions](https://github.com/google-research/google-research/tree/master/goemotions). Use selected single-label English comments including neutral examples. Informal online comments may contain offensive language and cultural bias.

Normalized text, removed duplicates between splits, regrouped selected labels into seven emotion groups plus neutral, fitted TF-IDF and balanced multinomial logistic regression. See train.py for exact mapping. The JSON reports use source-defined splits after filtering. No user messages used for training. Evaluation excludes routing, spoken transcription errors and response templates. Mixed test results include neutral comments. Dialogue-only test contains no neutral class. A validation cutoff targets 85% precision among selected non-neutral predictions. The high-confidence subset is skewed toward explicit cues and cannot represent all conversation. Handled negation, direct emotion statements and some scenarios separately at runtime.

## Reproduction

Use Python with scikit-learn 1.8, numpy and Node. Run from the project root.

```sh
mkdir -p /tmp/athena-emotions
cd /tmp/athena-emotions
curl -fsSL https://dl.fbaipublicfiles.com/parlai/empatheticdialogues/empatheticdialogues.tar.gz -o empathetic.tar.gz
tar xzf empathetic.tar.gz empatheticdialogues/{train,test,valid}.csv
for split in train dev test; do
 curl -fsSL "https://raw.githubusercontent.com/google-research/google-research/master/goemotions/data/$split.tsv" -o "$split.tsv"
done
cd -
OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 python training/emotions/train.py /tmp/athena-emotions
node training/emotion-test.cjs
```

SHA-256 input checksums

```
575489c079c9de1097062a01738f998590d6b7ead66dd1c9fd1d2ba01fd8bc62  dev.tsv
0587b2dd8b27b97352adbfc3fb083d46005c8946657fdc2b1ca8b1cc7f1f8be4  test.tsv
1c254a142be5c00e80d819b9ae1bbd36d94b2eeb8f4b1271846508d57e57d9c5  train.tsv
56f234d77b7dd1f005fd365bb17769cfe346c3c84295b69bc069c8ccb83be03d  empathetic.tar.gz
```
