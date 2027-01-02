# AI 体重机

拍正面、侧面两张照片，猜体重、体脂率、腰围、臀围。纯静态网页，照片只在浏览器里处理，不上传。**娱乐用途，不是医疗工具。**

## 怎么算

1. MediaPipe Pose（`vendor/`）检查姿势并抠出人体轮廓
2. `core.js` 把轮廓按身高归一，取 64 个高度的宽度和厚度
3. `model.json`（岭回归 + 4 个小神经网络平均）推算 BMI、腰围、臀围，再用身高换成体重
4. 体脂率用 RFM 公式：男 64 − 20 × 身高/腰围，女 76 − 20 × 身高/腰围（Woolcott & Bergman 2018）

## 准确度（BodyM 测试集，没参与训练的人）

| 测试集 | 体重平均误差 | 约 68% 的照片误差在 |
|---|---|---|
| testA（棚拍） | 3.1 kg | ±4.9% |
| testB（真实环境） | 4.6 kg | ±7.7% |

BMI 30 以上平均低估约 3.7 kg。体脂率没有拿真实体脂数据验证过。测试用的是数据集自带的轮廓，不包含本网页抠图和宽松衣服带来的误差。

## 授权

训练数据 [Amazon BodyM](https://registry.opendata.aws/bodym/) 只允许**非商业用途**。要收费或商用，必须换数据重新训练。MediaPipe 为 Apache 2.0（`vendor/LICENSE`）。

## 重新训练

在一个空目录里建 `bodym/` 和 `work/`，把 `tools/` 的脚本放进 `work/`：在 `bodym/` 里运行 `getm.py`（先下载各子集的三个 CSV），再回到上一层依次运行 `work/ext.py`、`work/tr.py`。`tools/feat.py` 与 `core.js` 必须保持一致。
